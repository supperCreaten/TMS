package com.tms.system.resource.service.impl;

import java.io.ByteArrayInputStream;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import com.tms.common.core.domain.model.AuthUser;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.poi.ExcelImportCommitResult;
import com.tms.common.utils.poi.ExcelImportHelper;
import com.tms.common.utils.poi.ExcelUtil;
import com.tms.system.resource.domain.enums.DriverStatusEnum;
import com.tms.system.resource.domain.dto.TmsDriverQuery;
import com.tms.system.resource.domain.dto.TmsDriverSaveReq;
import com.tms.system.resource.domain.vo.TmsCarrierVo;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.mapper.TmsCarrierMapper;
import com.tms.system.resource.mapper.TmsDriverMapper;
import com.tms.system.resource.service.ITmsDriverService;

/**
 * 司机 业务层处理
 */
@Service
public class TmsDriverServiceImpl implements ITmsDriverService {
    @Autowired
    private TmsDriverMapper driverMapper;
    @Autowired
    private TmsCarrierMapper carrierMapper;

    /**
     * 查询司机列表
     *
     * @param query 查询条件
     * @return 司机列表
     */
    @Override
    public List<TmsDriverVo> selectDriverList(TmsDriverQuery query) {
        return driverMapper.selectDriverList(query == null ? new TmsDriverQuery() : query);
    }

    /**
     * 按主键查询司机
     *
     * @param driverId 司机ID
     * @return 司机信息
     */
    @Override
    public TmsDriverVo selectDriverById(Long driverId) {
        return driverMapper.selectDriverById(driverId);
    }

    /**
     * 按绑定的系统用户查询司机
     *
     * @param userId 系统用户ID
     * @return 司机信息，无则 null
     */
    @Override
    public TmsDriverVo selectDriverByUserId(Long userId) {
        if (userId == null) {
            return null;
        }
        return driverMapper.selectDriverByUserId(userId);
    }

    /**
     * 解析当前登录用户对应的司机档案。
     * 社会司机、公司司机注册后都会绑定 user_id；若未绑定则按手机号兜底。
     *
     * @return 司机信息，无则 null
     */
    @Override
    public TmsDriverVo resolveCurrentDriver() {
        Long userId = SecurityUtils.getUserId();
        TmsDriverVo byUser = selectDriverByUserId(userId);
        if (byUser != null) {
            return byUser;
        }
        AuthUser user = SecurityUtils.getLoginUser().getUser();
        if (user == null || StringUtils.isEmpty(user.getPhone())) {
            return null;
        }
        return driverMapper.selectDriverByPhone(user.getPhone());
    }

    /**
     * 校验手机号唯一
     *
     * @param req 司机参数
     * @return true=唯一
     */
    @Override
    public boolean checkPhoneUnique(TmsDriverSaveReq req) {
        long id = req.getDriverId() == null ? -1L : req.getDriverId();
        TmsDriverVo info = driverMapper.checkPhoneUnique(req.getPhone());
        return info == null || info.getDriverId().longValue() == id;
    }

    /**
     * 校验身份证号唯一
     *
     * @param req 司机参数
     * @return true=唯一
     */
    @Override
    public boolean checkIdCardUnique(TmsDriverSaveReq req) {
        long id = req.getDriverId() == null ? -1L : req.getDriverId();
        TmsDriverVo info = driverMapper.checkIdCardUnique(req.getIdCardNo());
        return info == null || info.getDriverId().longValue() == id;
    }

    /**
     * 新增司机
     *
     * @param req 司机参数
     * @return 影响行数
     */
    @Override
    public int insertDriver(TmsDriverSaveReq req) {
        normalizeStatus(req, true);
        fillCompanyByCarrier(req);
        if (StringUtils.isEmpty(req.getDriverType())) {
            req.setDriverType(req.getCarrierId() == null ? "social" : "company");
        }
        req.setDriverNo(generateDriverNo());
        return driverMapper.insertDriver(req);
    }

    /**
     * 修改司机
     *
     * @param req 司机参数
     * @return 影响行数
     */
    @Override
    public int updateDriver(TmsDriverSaveReq req) {
        normalizeStatus(req, false);
        fillCompanyByCarrier(req);
        return driverMapper.updateDriver(req);
    }

    /** 新增默认空闲；修改未传状态则不改。非法状态拒绝。 */
    private void normalizeStatus(TmsDriverSaveReq req, boolean insert) {
        if (StringUtils.isEmpty(req.getStatus())) {
            if (insert) {
                req.setStatus(DriverStatusEnum.IDLE.getCode());
            }
            return;
        }
        if (DriverStatusEnum.getByCode(req.getStatus()) == null) {
            throw new ServiceException("司机状态不正确");
        }
    }

    /**
     * 按公司/承运商回填字段（承运商场景下 companyId = carrierId）
     */
    private void fillCompanyByCarrier(TmsDriverSaveReq req) {
        Long carrierId = req.getCarrierId() != null ? req.getCarrierId() : req.getCompanyId();
        if (carrierId == null) {
            req.setCarrierId(null);
            req.setCompanyId(null);
            req.setCompanyName(null);
            return;
        }
        TmsCarrierVo carrier = carrierMapper.selectCarrierById(carrierId);
        if (carrier == null) {
            throw new ServiceException("公司不存在或已删除");
        }
        req.setCarrierId(carrier.getCarrierId());
        req.setCompanyId(carrier.getCarrierId());
        req.setCompanyName(carrier.getCarrierName());
    }

    /**
     * 批量删除司机
     *
     * @param driverIds 司机ID数组
     * @return 影响行数
     */
    @Override
    public int deleteDriverByIds(Long[] driverIds) {
        if (driverIds == null || driverIds.length == 0) {
            return 0;
        }
        return driverMapper.deleteDriverByIds(driverIds);
    }

    /**
     * 导入司机
     *
     * @param file 导入文件
     * @param partialCommit true=部分校验通过入库；false=全部通过才入库
     * @param operName 操作人
     * @return 导入结果
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public ExcelImportCommitResult importDriver(MultipartFile file, boolean partialCommit, String operName) {
        if (file == null || file.isEmpty()) {
            throw new ServiceException("导入文件不能为空");
        }
        try {
            byte[] fileBytes = file.getBytes();
            ExcelUtil<TmsDriverVo> util = new ExcelUtil<>(TmsDriverVo.class);
            List<TmsDriverVo> vos = util.importExcel(new ByteArrayInputStream(fileBytes));
            if (vos == null || vos.isEmpty()) {
                throw new ServiceException("导入司机数据不能为空");
            }

            Map<Integer, String> errors = new LinkedHashMap<>();
            List<TmsDriverSaveReq> toInsert = new ArrayList<>();
            Set<String> pendingPhones = new HashSet<>();
            Set<String> pendingIdCards = new HashSet<>();

            List<String> importPhones = new ArrayList<>();
            List<String> importIdCards = new ArrayList<>();
            for (TmsDriverVo vo : vos) {
                if (vo == null) {
                    continue;
                }
                if (StringUtils.isNotEmpty(vo.getPhone())) {
                    importPhones.add(vo.getPhone());
                }
                if (StringUtils.isNotEmpty(vo.getIdCardNo())) {
                    importIdCards.add(vo.getIdCardNo());
                }
            }
            Set<String> existingPhones = importPhones.isEmpty()
                    ? new HashSet<>()
                    : new HashSet<>(driverMapper.selectExistingPhones(importPhones));
            Set<String> existingIdCards = importIdCards.isEmpty()
                    ? new HashSet<>()
                    : new HashSet<>(driverMapper.selectExistingIdCards(importIdCards));

            for (int i = 0; i < vos.size(); i++) {
                int sheetRow = i + 1;
                TmsDriverVo vo = vos.get(i);
                List<String> messages = new ArrayList<>();
                String validateMsg = ExcelImportHelper.validateRow(vo, TmsDriverVo.class);
                if (StringUtils.isNotEmpty(validateMsg)) {
                    messages.add(validateMsg);
                }
                TmsDriverSaveReq req = fromImportVo(vo);
                if (StringUtils.isEmpty(req.getStatus())) {
                    req.setStatus(DriverStatusEnum.IDLE.getCode());
                } else if (DriverStatusEnum.getByCode(req.getStatus()) == null) {
                    messages.add("司机状态不正确");
                }
                String phone = req.getPhone();
                String idCardNo = req.getIdCardNo();
                if (StringUtils.isNotEmpty(phone)) {
                    if (pendingPhones.contains(phone)) {
                        messages.add("导入文件中手机号重复");
                    } else if (existingPhones.contains(phone)) {
                        messages.add("手机号「" + phone + "」已存在");
                    }
                }
                if (StringUtils.isNotEmpty(idCardNo)) {
                    if (pendingIdCards.contains(idCardNo)) {
                        messages.add("导入文件中身份证号重复");
                    } else if (existingIdCards.contains(idCardNo)) {
                        messages.add("身份证号「" + idCardNo + "」已存在");
                    }
                }
                if (!messages.isEmpty()) {
                    errors.put(sheetRow, String.join("；", messages));
                    continue;
                }
                pendingPhones.add(phone);
                pendingIdCards.add(idCardNo);
                req.setCreateBy(operName);
                req.setUpdateBy(operName);
                toInsert.add(req);
            }

            ExcelImportCommitResult result = buildImportResult(vos.size(), errors, fileBytes, file.getOriginalFilename());
            if (!partialCommit && !errors.isEmpty()) {
                result.setSuccessCount(0);
                result.setMessage("校验未全部通过，未入库。失败 " + errors.size() + " 条，请下载错误日志");
                return result;
            }
            if (!toInsert.isEmpty()) {
                int nextSeq = nextDriverSeq();
                String prefix = "SJ" + new SimpleDateFormat("yyyyMMdd").format(new Date());
                for (TmsDriverSaveReq item : toInsert) {
                    fillCompanyByCarrier(item);
                    if (StringUtils.isEmpty(item.getStatus())) {
                        item.setStatus(DriverStatusEnum.IDLE.getCode());
                    }
                    item.setDriverNo(prefix + String.format("%04d", nextSeq++));
                }
                driverMapper.batchInsertDriver(toInsert);
            }
            result.setSuccessCount(toInsert.size());
            if (errors.isEmpty()) {
                result.setMessage("恭喜您，数据已全部导入成功！共 " + toInsert.size() + " 条");
            } else {
                result.setMessage("部分导入成功：成功 " + toInsert.size() + " 条，失败 " + errors.size() + " 条，请下载错误日志");
            }
            return result;
        } catch (ServiceException e) {
            throw e;
        } catch (Exception e) {
            throw new ServiceException("导入司机失败：" + e.getMessage());
        }
    }

    private ExcelImportCommitResult buildImportResult(int totalCount, Map<Integer, String> errors, byte[] fileBytes,
                                                      String originalFilename) {
        ExcelImportCommitResult result = new ExcelImportCommitResult();
        result.setTotalCount(totalCount);
        result.setFailCount(errors.size());
        result.setSuccessCount(0);
        if (!errors.isEmpty()) {
            String errorFileName = buildErrorFileName(originalFilename);
            result.setErrorFileName(errorFileName);
            result.setErrorFileBase64(ExcelImportHelper.toBase64(ExcelImportHelper.writeErrorColumn(fileBytes, errors)));
        }
        return result;
    }

    private String buildErrorFileName(String originalName) {
        if (StringUtils.isEmpty(originalName)) {
            return "司机导入错误明细.xlsx";
        }
        int dot = originalName.lastIndexOf('.');
        String prefix = dot > 0 ? originalName.substring(0, dot) : originalName;
        return prefix + "_错误明细.xlsx";
    }

    /** 生成司机编号：SJ + yyyyMMdd + 4位序号 */
    private String generateDriverNo() {
        String prefix = "SJ" + new SimpleDateFormat("yyyyMMdd").format(new Date());
        return prefix + String.format("%04d", nextDriverSeq());
    }

    /** 取当天下一个司机序号（导入批量时只查一次 max） */
    private int nextDriverSeq() {
        String prefix = "SJ" + new SimpleDateFormat("yyyyMMdd").format(new Date());
        String maxNo = driverMapper.selectMaxDriverNoByPrefix(prefix);
        if (StringUtils.isNotEmpty(maxNo) && maxNo.length() >= prefix.length() + 4) {
            try {
                return Integer.parseInt(maxNo.substring(prefix.length())) + 1;
            } catch (NumberFormatException ignored) {
                return 1;
            }
        }
        return 1;
    }

    /** Excel 导入行 → SaveReq */
    private static TmsDriverSaveReq fromImportVo(TmsDriverVo vo) {
        TmsDriverSaveReq req = new TmsDriverSaveReq();
        if (vo == null) {
            return req;
        }
        req.setDriverName(vo.getDriverName());
        req.setIdCardNo(vo.getIdCardNo());
        req.setGender(vo.getGender());
        req.setPhone(vo.getPhone());
        req.setLicenseType(vo.getLicenseType());
        req.setDrivingYears(vo.getDrivingYears());
        req.setEmergencyContact(vo.getEmergencyContact());
        req.setEmergencyPhone(vo.getEmergencyPhone());
        req.setAddress(vo.getAddress());
        req.setStatus(vo.getStatus());
        req.setRemark(vo.getRemark());
        return req;
    }
}
