package com.tms.system.contract.service.impl;

import java.io.File;
import java.io.FileOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.tms.common.config.TmsConfig;
import com.tms.common.constant.Constants;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.DateUtils;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.file.FileUploadUtils;
import com.tms.common.utils.file.FileUtils;
import com.tms.common.utils.uuid.IdUtils;
import com.tms.system.contract.domain.dto.TmsCsgnContractQueryDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSignReq;
import com.tms.system.contract.domain.dto.TmsCsgnContractSignSaveDTO;
import com.tms.system.contract.domain.enums.ContractParty;
import com.tms.system.contract.domain.enums.ContractStatus;
import com.tms.system.contract.domain.vo.ContractStatusCount;
import com.tms.system.contract.domain.vo.TmsCsgnContractSignDetailVO;
import com.tms.system.contract.domain.vo.TmsCsgnContractSignVO;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;
import com.tms.system.contract.mapper.TmsCsgnContractMapper;
import com.tms.system.contract.mapper.TmsCsgnContractSignMapper;
import com.tms.system.contract.pdf.ChineseAmountUtil;
import com.tms.system.contract.pdf.CsgnContractPdfModel;
import com.tms.system.contract.pdf.CsgnContractPdfService;
import com.tms.system.contract.service.TmsCsgnContractService;
import com.tms.system.order.domain.vo.TmsOrderCargoVo;
import com.tms.system.order.domain.vo.TmsOrderVo;
import com.tms.system.order.mapper.TmsOrderCargoMapper;
import com.tms.system.order.mapper.TmsOrderMapper;
import com.tms.system.resource.domain.vo.TmsCarrierVo;
import com.tms.system.resource.domain.vo.TmsCustomerVo;
import com.tms.system.resource.mapper.TmsCarrierMapper;
import com.tms.system.resource.mapper.TmsCustomerMapper;
import com.tms.system.system.domain.dto.SysFileInfoSaveReq;
import com.tms.system.system.domain.enums.OrgType;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.mapper.SysFileInfoMapper;
import com.tms.system.system.service.OrgAccessService;

/**
 * 托运合同服务实现（含签署与 PDF 生成）。
 */
@Service
public class TmsCsgnContractServiceImpl implements TmsCsgnContractService {
    private static final String CONTRACT_NO_PREFIX = "YS";
    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd");
    private static final DateTimeFormatter DATETIME_FMT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    @Autowired
    private TmsCsgnContractMapper csgnContractMapper;

    @Autowired
    private TmsCsgnContractSignMapper csgnContractSignMapper;

    @Autowired
    private OrgAccessService orgAccessService;

    @Autowired
    private TmsOrderMapper tmsOrderMapper;

    @Autowired
    private TmsOrderCargoMapper tmsOrderCargoMapper;

    @Autowired
    private TmsCustomerMapper customerMapper;

    @Autowired
    private TmsCarrierMapper carrierMapper;

    @Autowired
    private CsgnContractPdfService pdfService;

    @Autowired
    private SysFileInfoMapper fileInfoMapper;

    @Override
    public List<TmsCsgnContractVO> selectCsgnContractList(TmsCsgnContractQueryDTO query) {
        TmsCsgnContractQueryDTO safeQuery = query == null ? new TmsCsgnContractQueryDTO() : query;
        orgAccessService.applyCustomerCarrierScope(safeQuery);
        return csgnContractMapper.selectCsgnContractList(safeQuery);
    }

    @Override
    public TmsCsgnContractVO selectCsgnContractById(Long id) {
        return requireContract(id);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int insertCsgnContract(TmsCsgnContractSaveDTO contract) {
        contract.setContractNo(generateContractNo());
        contract.setContractName(generateContractName(contract));
        contract.setContractStatus(ContractStatus.PENDING_BOTH.getCode());
        return csgnContractMapper.insertCsgnContract(contract);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int updateCsgnContract(TmsCsgnContractSaveDTO contract) {
        return csgnContractMapper.updateCsgnContract(contract);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public int deleteCsgnContractByIds(Long[] ids) {
        return csgnContractMapper.deleteCsgnContractByIds(ids);
    }

    /**
     * 签署页聚合详情：补存证号；无 PDF 时首次生成并落库。
     *
     * @param id 合同主键
     * @return 签署页 VO（含货物、双方签署状态）
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public TmsCsgnContractSignDetailVO selectSignDetail(Long id) {
        TmsCsgnContractVO contract = requireContract(id);
        prepareContractForSigning(contract);
        if (StringUtils.isEmpty(contract.getPdfUrl())) {
            regenerateAndPersistPdf(contract);
        }
        return buildSignDetail(contract);
    }

    /**
     * 预览 PDF：优先读已落库文件；文件缺失时再渲染（不强制落库，避免与详情接口重复写）。
     *
     * @param id 合同主键
     * @return PDF 字节流
     */
    @Override
    public byte[] previewPdf(Long id) {
        TmsCsgnContractVO contract = requireContract(id);
        // 详情接口通常已做过 prepare；此处兜底，保证单独调预览也能用
        prepareContractForSigning(contract);

        byte[] cached = CsgnContractPdfService.readProfileFile(contract.getPdfUrl());
        if (cached != null && cached.length > 0) {
            return cached;
        }
        // 缓存缺失：渲染并落库，后续刷新可直接读盘
        regenerateAndPersistPdf(contract);
        cached = CsgnContractPdfService.readProfileFile(contract.getPdfUrl());
        if (cached != null && cached.length > 0) {
            return cached;
        }
        return pdfService.render(buildPdfModel(loadViewContext(contract)));
    }

    /**
     * 甲/乙方签署：落签名（乙方可带章）→ 重渲 PDF → 按双方是否齐签更新状态。
     *
     * @param req 签署请求（合同ID、方别、签名/印章 base64）
     * @return 最新签署详情
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public TmsCsgnContractSignDetailVO sign(TmsCsgnContractSignReq req) {
        if (req == null || req.getContractId() == null) {
            throw new ServiceException("合同ID不能为空");
        }
        String party = normalizeParty(req.getParty());
        TmsCsgnContractVO contract = requireContract(req.getContractId());
        ContractViewContext ctx = loadViewContext(contract);
        assertCanSign(party, ctx.order());

        if (ContractStatus.SIGNED.getCode().equals(contract.getContractStatus())) {
            throw new ServiceException("合同已完成签署");
        }
        boolean isPartyA = ContractParty.A.getCode().equals(party);
        TmsCsgnContractSignVO existing = isPartyA ? ctx.signs().partyA() : ctx.signs().partyB();
        if (existing != null && StringUtils.isNotEmpty(existing.getSignUrl())) {
            throw new ServiceException(isPartyA ? "甲方已签署，请勿重复操作" : "乙方已签署，请勿重复操作");
        }

        byte[] signBytes = decodeBase64Image(req.getSignatureBase64());
        String signUrl = saveBinary(signBytes, "png", "image/png",
                "csgn_sign:" + contract.getId() + ":" + party).url();

        String sealUrl = null;
        if (ContractParty.B.getCode().equals(party) && StringUtils.isNotEmpty(req.getSealBase64())) {
            byte[] sealBytes = decodeBase64Image(req.getSealBase64());
            sealUrl = saveBinary(sealBytes, "png", "image/png",
                    "csgn_seal:" + contract.getId() + ":" + party).url();
        }

        Date now = new Date();
        String operator = SecurityUtils.getNickName();
        TmsCsgnContractSignSaveDTO save = new TmsCsgnContractSignSaveDTO();
        save.setContractId(contract.getId());
        save.setParty(party);
        save.setSignUrl(signUrl);
        save.setSealUrl(sealUrl);
        save.setSignTime(now);
        save.setSignBy(operator);
        save.setCreateBy(operator);
        save.setUpdateBy(operator);
        if (existing == null) {
            csgnContractSignMapper.insertSign(save);
        } else {
            save.setId(existing.getId());
            csgnContractSignMapper.updateSign(save);
        }

        // regenerate 内部会按最新签署记录写 status / pdf 元数据，无需再查一次更新
        regenerateAndPersistPdf(contract);
        return buildSignDetail(contract);
    }

    /**
     * 组装签署页 VO。订单/甲乙方/签署记录走一次 {@link #loadViewContext}。
     *
     * @param contract 合同主表（已含最新 pdf/status）
     * @return 签署详情
     */
    private TmsCsgnContractSignDetailVO buildSignDetail(TmsCsgnContractVO contract) {
        ContractViewContext ctx = loadViewContext(contract);
        TmsCsgnContractSignDetailVO detail = new TmsCsgnContractSignDetailVO();
        detail.setId(contract.getId());
        detail.setContractNo(contract.getContractNo());
        detail.setOrderId(contract.getOrderId());
        detail.setOrderNo(contract.getOrderNo());
        detail.setContractName(contract.getContractName());
        detail.setContractStatus(contract.getContractStatus());
        detail.setPartyA(contract.getPartyA());
        detail.setPartyB(contract.getPartyB());
        detail.setContractAmount(contract.getContractAmount());
        detail.setCustomerQuote(contract.getCustomerQuote());
        detail.setContractStartTime(contract.getContractStartTime());
        detail.setContractEndTime(contract.getContractEndTime());
        detail.setRemark(contract.getRemark());
        detail.setPdfUrl(contract.getPdfUrl());
        detail.setEvidenceNo(contract.getEvidenceNo());

        TmsOrderVo order = ctx.order();
        if (order != null) {
            detail.setOriginText(joinRegion(order.getOriginText()));
            detail.setDestinationText(joinRegion(order.getDestinationText()));
            detail.setSenderAddress(order.getSenderAddress());
            detail.setReceiverAddress(order.getReceiverAddress());
            detail.setTransportTypeText(StringUtils.nvl(order.getTransportTypeText(), order.getTransportType()));
            detail.setExpectArriveTime(order.getExpectArriveTime());
            detail.setCargoList(order.getCargoList() == null ? List.of() : order.getCargoList());
        }
        if (ctx.customer() != null) {
            detail.setPartyATaxNo(ctx.customer().getTaxNo());
            detail.setPartyAAddress(ctx.customer().getCompanyAddress());
            detail.setPartyAContact(ctx.customer().getContactName());
            detail.setPartyAPhone(ctx.customer().getContactPhone());
        }
        if (ctx.carrier() != null) {
            detail.setPartyBTaxNo(ctx.carrier().getTaxNo());
            detail.setPartyBAddress(ctx.carrier().getCompanyAddress());
            detail.setPartyBContact(ctx.carrier().getContactName());
            detail.setPartyBPhone(ctx.carrier().getContactPhone());
        }

        detail.setPartyASign(ctx.signs().partyA());
        detail.setPartyBSign(ctx.signs().partyB());
        detail.setPartyASigned(ctx.signs().partyAOk());
        detail.setPartyBSigned(ctx.signs().partyBOk());
        return detail;
    }

    /**
     * 由视图上下文填充 PDF 渲染模型。
     *
     * @param ctx 订单 + 甲乙方 + 签署对
     * @return PDF 模型
     */
    private CsgnContractPdfModel buildPdfModel(ContractViewContext ctx) {
        TmsCsgnContractVO contract = ctx.contract();
        SignPair signs = ctx.signs();
        TmsOrderVo order = ctx.order();

        CsgnContractPdfModel model = new CsgnContractPdfModel();
        model.setContractNo(nvl(contract.getContractNo()));
        model.setEvidenceNo(nvl(contract.getEvidenceNo(), "待生成"));
        model.setPendingWatermark(!(signs.partyAOk() && signs.partyBOk()));

        model.setPartyAName(nvl(contract.getPartyA()));
        model.setPartyBName(nvl(contract.getPartyB()));
        if (ctx.customer() != null) {
            model.setPartyATaxNo(nvl(ctx.customer().getTaxNo()));
            model.setPartyAAddress(nvl(ctx.customer().getCompanyAddress()));
            model.setPartyAContact(nvl(ctx.customer().getContactName()));
            model.setPartyAPhone(nvl(ctx.customer().getContactPhone()));
        }
        if (ctx.carrier() != null) {
            model.setPartyBTaxNo(nvl(ctx.carrier().getTaxNo()));
            model.setPartyBAddress(nvl(ctx.carrier().getCompanyAddress()));
            model.setPartyBContact(nvl(ctx.carrier().getContactName()));
            model.setPartyBPhone(nvl(ctx.carrier().getContactPhone()));
        }

        if (order != null) {
            String origin = joinRegion(order.getOriginText());
            String dest = joinRegion(order.getDestinationText());
            model.setRouteText(origin + "（" + nvl(order.getSenderAddress()) + "） → "
                    + dest + "（" + nvl(order.getReceiverAddress()) + "）");
            model.setTransportTypeText(nvl(order.getTransportTypeText(), nvl(order.getTransportType(), "公路运输")));
            model.setExpectArriveTime(formatDateTime(order.getExpectArriveTime()));

            List<TmsOrderCargoVo> cargos = order.getCargoList();
            BigDecimal totalQty = BigDecimal.ZERO;
            BigDecimal totalWeight = BigDecimal.ZERO;
            if (cargos != null) {
                int i = 1;
                for (TmsOrderCargoVo cargo : cargos) {
                    CsgnContractPdfModel.CargoLine line = new CsgnContractPdfModel.CargoLine();
                    line.setIndex(i++);
                    line.setCargoName(nvl(cargo.getCargoName()));
                    line.setCargoTypeText(nvl(cargo.getCargoTypeText(), nvl(cargo.getCargoType())));
                    String qty = formatNumber(cargo.getQuantity());
                    String unit = nvl(cargo.getUnitText(), nvl(cargo.getUnit(), ""));
                    line.setQuantityText(StringUtils.isEmpty(unit) ? qty : qty + " " + unit);
                    line.setWeightText(formatNumber(cargo.getWeight()));
                    model.getCargoLines().add(line);
                    if (cargo.getQuantity() != null) {
                        totalQty = totalQty.add(cargo.getQuantity());
                    }
                    if (cargo.getWeight() != null) {
                        totalWeight = totalWeight.add(cargo.getWeight());
                    }
                }
            }
            model.setTotalQuantity(formatNumber(totalQty));
            model.setTotalWeight(formatNumber(totalWeight));
        } else {
            model.setRouteText("-");
            model.setTransportTypeText("公路运输");
            model.setExpectArriveTime("-");
            model.setTotalQuantity("0");
            model.setTotalWeight("0");
        }

        model.setContractStartTime(formatLocalDate(contract.getContractStartTime()));
        model.setContractEndTime(formatLocalDate(contract.getContractEndTime()));
        BigDecimal amount = contract.getContractAmount() != null ? contract.getContractAmount()
                : contract.getCustomerQuote();
        model.setAmount(CsgnContractPdfService.formatMoney(amount));
        model.setAmountChinese(ChineseAmountUtil.toChinese(amount));

        if (signs.partyAOk()) {
            TmsCsgnContractSignVO a = signs.partyA();
            model.setPartyASignBy(nvl(a.getSignBy()));
            model.setPartyASignDate(formatDateTime(a.getSignTime()));
            model.setPartyASignImgDataUri(toImageDataUri(a.getSignUrl()));
        } else {
            model.setPartyASignBy("-");
            model.setPartyASignDate("____年__月__日");
        }
        if (signs.partyBOk()) {
            TmsCsgnContractSignVO b = signs.partyB();
            model.setPartyBSignBy(nvl(b.getSignBy()));
            model.setPartyBSignDate(formatDateTime(b.getSignTime()));
            model.setPartyBSignImgDataUri(toImageDataUri(b.getSignUrl()));
            model.setPartyBSealImgDataUri(toImageDataUri(b.getSealUrl()));
        } else {
            model.setPartyBSignBy("-");
            model.setPartyBSignDate("____年__月__日");
        }
        return model;
    }

    /**
     * 重新渲染 PDF 并更新主表 pdf 元数据与签署状态。
     * <p>双方均已签 → 3已签署；仅甲方已签 → 2待乙方；仅乙方已签 → 1待甲方；都未签 → 0待双方。</p>
     *
     * @param contract 合同（方法内会回写 pdfUrl/pdfFileId/status）
     */
    private void regenerateAndPersistPdf(TmsCsgnContractVO contract) {
        ensureEvidenceNo(contract);
        ContractViewContext ctx = loadViewContext(contract);
        byte[] pdf = pdfService.render(buildPdfModel(ctx));
        StoredFile stored = saveBinary(pdf, "pdf", "application/pdf", "csgn_pdf:" + contract.getId());

        String status = resolveSignStatus(ctx.signs(), contract.getContractStatus());
        String operator = safeOperator();
        csgnContractMapper.updateContractPdfMeta(contract.getId(), stored.url(), stored.fileId(),
                contract.getEvidenceNo(), status, operator);
        contract.setPdfUrl(stored.url());
        contract.setPdfFileId(stored.fileId());
        contract.setContractStatus(status);
    }

    /**
     * 按甲乙签署进度解析合同状态。
     *
     * @param signs          双方签署记录
     * @param currentStatus  当前主表状态（已签署则保持）
     * @return 状态码
     */
    private static String resolveSignStatus(SignPair signs, String currentStatus) {
        if (signs.partyAOk() && signs.partyBOk()) {
            return ContractStatus.SIGNED.getCode();
        }
        if (ContractStatus.SIGNED.getCode().equals(currentStatus)) {
            return ContractStatus.SIGNED.getCode();
        }
        if (signs.partyAOk()) {
            return ContractStatus.PENDING_B.getCode();
        }
        if (signs.partyBOk()) {
            return ContractStatus.PENDING_A.getCode();
        }
        return ContractStatus.PENDING_BOTH.getCode();
    }

    /**
     * 进入签署流程的公共副作用：补存证号。
     *
     * @param contract 合同主表（内存字段同步更新）
     */
    private void prepareContractForSigning(TmsCsgnContractVO contract) {
        ensureEvidenceNo(contract);
    }

    /**
     * 一次加载订单、客户、承运商、双方签署记录，供详情/PDF/权限复用。
     *
     * @param contract 合同
     * @return 视图上下文
     */
    private ContractViewContext loadViewContext(TmsCsgnContractVO contract) {
        TmsOrderVo order = loadOrder(contract.getOrderId());
        TmsCustomerVo customer = null;
        TmsCarrierVo carrier = null;
        if (order != null) {
            if (order.getCustomerId() != null) {
                customer = customerMapper.selectCustomerById(order.getCustomerId());
            }
            if (order.getCarrierId() != null) {
                carrier = carrierMapper.selectCarrierById(order.getCarrierId());
            }
        }
        return new ContractViewContext(contract, order, customer, carrier, loadSignPair(contract.getId()));
    }

    /**
     * 按合同一次查出甲乙签署记录。
     *
     * @param contractId 合同 ID
     * @return 双方签署对
     */
    private SignPair loadSignPair(Long contractId) {
        List<TmsCsgnContractSignVO> list = csgnContractSignMapper.selectByContractId(contractId);
        TmsCsgnContractSignVO a = null;
        TmsCsgnContractSignVO b = null;
        if (list != null) {
            for (TmsCsgnContractSignVO item : list) {
                if (ContractParty.A.getCode().equals(item.getParty())) {
                    a = item;
                } else if (ContractParty.B.getCode().equals(item.getParty())) {
                    b = item;
                }
            }
        }
        return new SignPair(a, b);
    }

    /** 落盘结果：访问 URL + 文件表主键 */
    private record StoredFile(String url, Long fileId) {
    }

    /** 甲乙签署记录对 */
    private record SignPair(TmsCsgnContractSignVO partyA, TmsCsgnContractSignVO partyB) {
        boolean partyAOk() {
            return partyA != null && StringUtils.isNotEmpty(partyA.getSignUrl());
        }

        boolean partyBOk() {
            return partyB != null && StringUtils.isNotEmpty(partyB.getSignUrl());
        }
    }

    /** 签署页 / PDF 共用加载上下文 */
    private record ContractViewContext(
            TmsCsgnContractVO contract,
            TmsOrderVo order,
            TmsCustomerVo customer,
            TmsCarrierVo carrier,
            SignPair signs) {
    }

    /**
     * 将二进制写入 upload 目录并登记文件表。
     *
     * @param data        文件内容
     * @param ext         扩展名（不含点）
     * @param contentType MIME
     * @param remark      业务备注
     * @return 存储结果
     */
    private StoredFile saveBinary(byte[] data, String ext, String contentType, String remark) {
        try {
            String pathName = DateUtils.datePath() + "/" + IdUtils.fastUUID() + "." + ext;
            File file = FileUploadUtils.getAbsoluteFile(TmsConfig.getUploadPath(), pathName);
            try (FileOutputStream fos = new FileOutputStream(file)) {
                fos.write(data);
            }
            String storedPath = FileUploadUtils.getPathFileName(TmsConfig.getUploadPath(), pathName);
            String url = storedPath.startsWith(Constants.RESOURCE_PREFIX) ? storedPath
                    : Constants.RESOURCE_PREFIX + "/" + storedPath;

            SysFileInfoSaveReq info = new SysFileInfoSaveReq();
            info.setOriginalFilename("contract." + ext);
            info.setFileName(url);
            info.setNewFileName(FileUtils.getName(url));
            info.setUrl(url);
            info.setFileSize((long) data.length);
            info.setFileType(ext);
            info.setContentType(contentType);
            info.setRemark(remark);
            info.setCreateBy(safeOperator());
            fileInfoMapper.insertFile(info);
            return new StoredFile(url, info.getFileId());
        } catch (Exception e) {
            throw new ServiceException("保存签署文件失败：" + e.getMessage());
        }
    }

    /**
     * 若无存证号则生成并写库。
     *
     * @param contract 合同
     */
    private void ensureEvidenceNo(TmsCsgnContractVO contract) {
        if (StringUtils.isNotEmpty(contract.getEvidenceNo())) {
            return;
        }
        String no = contract.getContractNo();
        String suffix = StringUtils.isNotEmpty(no) && no.length() >= 4
                ? no.substring(no.length() - 4)
                : IdUtils.fastSimpleUUID().substring(0, 4);
        String evidenceNo = "BC-" + suffix.toUpperCase(Locale.ROOT);
        contract.setEvidenceNo(evidenceNo);
        csgnContractMapper.updateContractPdfMeta(contract.getId(), contract.getPdfUrl(), contract.getPdfFileId(),
                evidenceNo, StringUtils.nvl(contract.getContractStatus(), ContractStatus.PENDING_BOTH.getCode()), safeOperator());
    }

    /**
     * 校验当前用户是否可签署指定方。
     * <p>甲方仅本单客户可签，乙方仅本单承运商可签；平台不可代签。</p>
     *
     * @param party A 或 B
     * @param order 关联订单（可空）
     */
    private void assertCanSign(String party, TmsOrderVo order) {
        if (order == null) {
            throw new ServiceException("当前账号无权签署本合同");
        }
        SysUserVo user = orgAccessService.currentUser();
        if (ContractParty.A.getCode().equals(party)) {
            if (!OrgType.isCustomer(user.getCompanyType())
                    || user.getCompanyId() == null
                    || !user.getCompanyId().equals(order.getCustomerId())) {
                throw new ServiceException("仅客户方可签署甲方");
            }
            return;
        }
        if (ContractParty.B.getCode().equals(party)) {
            if (!OrgType.isCarrier(user.getCompanyType())
                    || user.getCompanyId() == null
                    || !user.getCompanyId().equals(order.getCarrierId())) {
                throw new ServiceException("仅承运商方可签署乙方");
            }
            return;
        }
        throw new ServiceException("签署方无效");
    }

    /**
     * 按主键取合同，不存在则抛业务异常。
     *
     * @param id 合同 ID
     * @return 合同 VO
     */
    private TmsCsgnContractVO requireContract(Long id) {
        if (id == null) {
            throw new ServiceException("合同ID不能为空");
        }
        TmsCsgnContractVO contract = csgnContractMapper.selectCsgnContractById(id);
        if (contract == null) {
            throw new ServiceException("托运合同不存在");
        }
        return contract;
    }

    /**
     * 加载订单及货物明细。
     *
     * @param orderId 订单 ID
     * @return 订单；不存在或异常返回 null
     */
    private TmsOrderVo loadOrder(Long orderId) {
        if (orderId == null) {
            return null;
        }
        try {
            TmsOrderVo order = tmsOrderMapper.selectOrderById(orderId);
            if (order == null) {
                return null;
            }
            List<TmsOrderCargoVo> cargoList = tmsOrderCargoMapper.selectCargoListByOrderId(orderId);
            order.setCargoList(cargoList == null ? List.of() : cargoList);
            return order;
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * 规范化签署方参数。
     *
     * @param party 原始方别
     * @return 大写 A 或 B
     */
    private static String normalizeParty(String party) {
        ContractParty normalized = ContractParty.fromCode(party);
        if (normalized == null) {
            throw new ServiceException("签署方仅支持 A 或 B");
        }
        return normalized.getCode();
    }

    /**
     * 解码签名/印章 Base64（支持 data URL 前缀）。
     *
     * @param raw Base64 或 data URL
     * @return 图片字节
     */
    private static byte[] decodeBase64Image(String raw) {
        if (StringUtils.isEmpty(raw)) {
            throw new ServiceException("签名数据为空");
        }
        String data = raw.trim();
        int idx = data.indexOf("base64,");
        if (idx >= 0) {
            data = data.substring(idx + "base64,".length());
        }
        try {
            byte[] bytes = Base64.getDecoder().decode(data);
            if (bytes.length < 32) {
                throw new ServiceException("签名数据无效");
            }
            return bytes;
        } catch (IllegalArgumentException e) {
            throw new ServiceException("签名 Base64 解析失败");
        }
    }

    /**
     * 将 profile 路径图片转为 data URI，供 PDF 内嵌。
     *
     * @param profileUrl 图片访问路径
     * @return data URI；读失败返回 null
     */
    private static String toImageDataUri(String profileUrl) {
        byte[] bytes = CsgnContractPdfService.readProfileFile(profileUrl);
        if (bytes == null) {
            return null;
        }
        String mime = "image/png";
        String lower = profileUrl == null ? "" : profileUrl.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            mime = "image/jpeg";
        }
        return CsgnContractPdfService.toDataUri(bytes, mime);
    }

    /**
     * 拼接省市区文案。
     *
     * @param parts 区域名称列表
     * @return 拼接结果；空则 "-"
     */
    private static String joinRegion(List<String> parts) {
        if (parts == null || parts.isEmpty()) {
            return "-";
        }
        return parts.stream().filter(StringUtils::isNotEmpty).collect(Collectors.joining(""));
    }

    /**
     * 数字展示格式（整数去小数位，否则两位）。
     *
     * @param value 数值
     * @return 字符串；null → "0"
     */
    private static String formatNumber(BigDecimal value) {
        if (value == null) {
            return "0";
        }
        return value.stripTrailingZeros().scale() <= 0
                ? value.setScale(0, RoundingMode.HALF_UP).toPlainString()
                : value.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    /**
     * 本地日期格式化。
     *
     * @param date 日期
     * @return yyyy-MM-dd；null → "-"
     */
    private static String formatLocalDate(LocalDate date) {
        return date == null ? "-" : DATE_FMT.format(date);
    }

    /**
     * 日期时间格式化。
     *
     * @param date 时间
     * @return yyyy-MM-dd HH:mm:ss；null → "-"
     */
    private static String formatDateTime(Date date) {
        if (date == null) {
            return "-";
        }
        return DATETIME_FMT.format(date.toInstant().atZone(ZoneId.systemDefault()).toLocalDateTime());
    }

    private static String nvl(String value) {
        return StringUtils.isEmpty(value) ? "-" : value;
    }

    private static String nvl(String value, String fallback) {
        return StringUtils.isEmpty(value) ? fallback : value;
    }

    /**
     * 当前操作人昵称；取不到时返回 system。
     *
     * @return 操作人
     */
    private String safeOperator() {
        try {
            return SecurityUtils.getNickName();
        } catch (Exception e) {
            return "system";
        }
    }

    /**
     * 生成合同编号：YS + yyyyMMdd + 4 位序号。
     *
     * @return 新合同编号
     */
    private String generateContractNo() {
        String prefix = CONTRACT_NO_PREFIX + LocalDate.now().format(DAY_FMT);
        String maxNo = csgnContractMapper.selectMaxContractNoByPrefix(prefix);
        int seq = 1;
        if (StringUtils.isNotEmpty(maxNo) && maxNo.length() >= prefix.length() + 4) {
            try {
                seq = Integer.parseInt(maxNo.substring(prefix.length())) + 1;
            } catch (NumberFormatException ignored) {
                seq = 1;
            }
        }
        return prefix + String.format("%04d", seq);
    }

    /**
     * 按甲乙方名称生成合同标题。
     *
     * @param contract 保存 DTO
     * @return 合同名称（最长 100）
     */
    private String generateContractName(TmsCsgnContractSaveDTO contract) {
        String partyA = StringUtils.trim(contract.getPartyA());
        String partyB = StringUtils.trim(contract.getPartyB());
        String name = partyA + "-" + partyB + "托运合同";
        if (name.length() > 100) {
            name = name.substring(0, 100);
        }
        return name;
    }

    @Override
    public Map<String, String> countFormContractStatus() {
        Map<String, ContractStatusCount> raw = csgnContractMapper.countFormContractStatus();
        Map<String, String> result = new LinkedHashMap<>();
        if (raw == null || raw.isEmpty()) {
            return result;
        }
        raw.forEach((status, row) -> {
            if (status == null) {
                return;
            }
            Long count = row == null ? null : row.getCount();
            result.put(status, count == null ? "0" : String.valueOf(count));
        });
        return result;
    }
}
