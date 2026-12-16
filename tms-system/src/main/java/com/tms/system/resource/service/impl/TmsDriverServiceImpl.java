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

import org.jspecify.annotations.NonNull;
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
import com.tms.system.message.domain.dto.SysMessageSaveReq;
import com.tms.system.message.service.ISysMessageService;
import com.tms.system.resource.domain.enums.DriverCertStatusEnum;
import com.tms.system.resource.domain.enums.DriverStatusEnum;
import com.tms.system.resource.domain.enums.VehicleStatusEnum;
import com.tms.system.resource.domain.dto.TmsDriverCertAuditReq;
import com.tms.system.resource.domain.dto.TmsDriverCertSubmitReq;
import com.tms.system.resource.domain.dto.TmsDriverQuery;
import com.tms.system.resource.domain.dto.TmsDriverSaveReq;
import com.tms.system.resource.domain.dto.TmsVehicleQuery;
import com.tms.system.resource.domain.dto.TmsVehicleSaveReq;
import com.tms.system.resource.domain.vo.TmsCarrierVo;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.domain.vo.TmsVehicleVo;
import com.tms.system.resource.mapper.TmsCarrierMapper;
import com.tms.system.resource.mapper.TmsDriverMapper;
import com.tms.system.resource.service.ITmsDriverService;
import com.tms.system.resource.service.ITmsVehicleService;

/**
 * 司机 业务层处理
 */
@Service
public class TmsDriverServiceImpl implements ITmsDriverService {
    @Autowired
    private TmsDriverMapper driverMapper;
    @Autowired
    private TmsCarrierMapper carrierMapper;
    @Autowired
    private ITmsVehicleService vehicleService;
    @Autowired
    private ISysMessageService messageService;
    private static @NonNull TmsDriverSaveReq getUpdate(TmsDriverCertSubmitReq req, TmsDriverVo driver) {
        Date now = new Date();
        TmsDriverSaveReq update = new TmsDriverSaveReq();
        update.setDriverId(driver.getDriverId());
        update.setDriverName(req.getDriverName().trim());
        update.setIdCardNo(driver.getIdCardNo());
        update.setGender(driver.getGender());
        update.setPhone(driver.getPhone());
        update.setLicenseType(req.getLicenseType().trim());
        update.setDrivingYears(req.getDrivingYears());
        update.setEmergencyContact(req.getEmergencyContact().trim());
        update.setEmergencyPhone(req.getEmergencyPhone().trim());
        update.setAddress(StringUtils.trim(req.getAddress()));
        update.setCarrierId(driver.getCarrierId());
        update.setCompanyId(driver.getCompanyId());
        update.setCompanyName(driver.getCompanyName());
        update.setDriverType(driver.getDriverType());
        update.setUserId(driver.getUserId());
        update.setIdCardFrontUrl(req.getIdCardFrontUrl().trim());
        update.setIdCardBackUrl(req.getIdCardBackUrl().trim());
        update.setLicenseFrontUrl(req.getLicenseFrontUrl().trim());
        update.setLicenseBackUrl(req.getLicenseBackUrl().trim());
        update.setCertStatus(DriverCertStatusEnum.PENDING.getCode());
        update.setCertRejectReason("");
        update.setCertSubmitTime(now);
        update.setCertAuditTime(null);
        update.setCertAuditBy("");
        update.setStatus(driver.getStatus());
        update.setUpdateBy(SecurityUtils.getUsername());
        return update;
    }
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
        return enrichDriver(driverMapper.selectDriverById(driverId));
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
        return enrichDriver(driverMapper.selectDriverByUserId(userId));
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
        return enrichDriver(driverMapper.selectDriverByPhone(user.getPhone()));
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
        if (StringUtils.isEmpty(req.getCertStatus())) {
            // 公司司机后台录入默认通过；社会司机需自助提审
            req.setCertStatus("company".equals(req.getDriverType())
                    ? DriverCertStatusEnum.APPROVED.getCode()
                    : DriverCertStatusEnum.NONE.getCode());
            if (DriverCertStatusEnum.APPROVED.getCode().equals(req.getCertStatus())) {
                req.setCertAuditBy(StringUtils.isNotEmpty(req.getCreateBy()) ? req.getCreateBy() : "system");
                req.setCertAuditTime(new Date());
            }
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

    /**
     * 社会司机提交资质认证（证件 + 车辆一次提交）
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void submitCert(TmsDriverCertSubmitReq req) {
        TmsDriverVo driver = resolveCurrentDriver();
        if (driver == null) {
            throw new ServiceException("未找到司机档案");
        }
        if (!"social".equals(driver.getDriverType())) {
            throw new ServiceException("仅社会司机可提交资质认证");
        }
        if (DriverCertStatusEnum.PENDING.getCode().equals(driver.getCertStatus())) {
            throw new ServiceException("认证审核中，请耐心等待");
        }
        if (DriverCertStatusEnum.APPROVED.getCode().equals(driver.getCertStatus())) {
            throw new ServiceException("认证已通过，无需重复提交");
        }
        if (!req.getEmergencyPhone().matches("^1\\d{10}$")) {
            throw new ServiceException("请输入正确的联系人电话");
        }

        TmsDriverSaveReq update = getUpdate(req, driver);
        driverMapper.updateDriver(update);
        // 提交即写入车辆管理，状态=待审核，审核通过后才可使用
        upsertCertVehicle(driver.getDriverId(), req, VehicleStatusEnum.PENDING_CERT.getCode());

        notifyDriverCert(
                driver.getUserId(),
                driver.getDriverId(),
                "资质认证已提交",
                "您的资质认证资料已提交，当前状态：待审核。平台审核通过后即可抢单，可在「我的-资质认证」查看进度。");
    }



    /**
     * 审核通过
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void approveCert(Long driverId) {
        if (driverId == null) {
            throw new ServiceException("司机ID不能为空");
        }
        TmsDriverVo driver = selectDriverById(driverId);
        if (driver == null) {
            throw new ServiceException("司机不存在");
        }
        if (!DriverCertStatusEnum.PENDING.getCode().equals(driver.getCertStatus())) {
            throw new ServiceException("仅待审核状态可审核通过");
        }
        Date now = new Date();
        activateCertVehicle(driver.getDriverId());
        TmsDriverSaveReq update = copyDriverForCertUpdate(driver);
        update.setCertStatus(DriverCertStatusEnum.APPROVED.getCode());
        update.setCertRejectReason("");
        update.setCertAuditTime(now);
        update.setCertAuditBy(SecurityUtils.getUsername());
        update.setUpdateBy(SecurityUtils.getUsername());
        driverMapper.updateDriver(update);
        notifyDriverCert(
                driver.getUserId(),
                driver.getDriverId(),
                "资质认证已通过",
                "恭喜！您的资质认证已审核通过，现在可以在货源大厅抢单了。");
    }

    /**
     * 驳回认证
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void rejectCert(TmsDriverCertAuditReq req) {
        if (req == null || req.getDriverId() == null) {
            throw new ServiceException("司机ID不能为空");
        }
        if (StringUtils.isEmpty(req.getRejectReason())) {
            throw new ServiceException("请填写驳回原因");
        }
        TmsDriverVo driver = selectDriverById(req.getDriverId());
        if (driver == null) {
            throw new ServiceException("司机不存在");
        }
        if (!DriverCertStatusEnum.PENDING.getCode().equals(driver.getCertStatus())) {
            throw new ServiceException("仅待审核状态可驳回");
        }
        String reason = req.getRejectReason().trim();
        Date now = new Date();
        TmsDriverSaveReq update = copyDriverForCertUpdate(driver);
        update.setCertStatus(DriverCertStatusEnum.REJECTED.getCode());
        update.setCertRejectReason(reason);
        update.setCertAuditTime(now);
        update.setCertAuditBy(SecurityUtils.getUsername());
        update.setUpdateBy(SecurityUtils.getUsername());
        driverMapper.updateDriver(update);
        notifyDriverCert(
                driver.getUserId(),
                driver.getDriverId(),
                "资质认证已驳回",
                "您的资质认证未通过。驳回原因：" + reason + "。请修改资料后重新提交。");
    }

    /**
     * 资质认证结果通知司机
     */
    private void notifyDriverCert(Long userId, Long driverId, String title, String content) {
        if (userId == null) {
            return;
        }
        SysMessageSaveReq message = new SysMessageSaveReq();
        message.setUserId(userId);
        message.setTitle(title);
        message.setContent(content);
        message.setMsgType("system");
        message.setBizType("driver_cert");
        message.setBizId(driverId == null ? null : String.valueOf(driverId));
        message.setCreateBy(SecurityUtils.getUsername());
        messageService.sendMessage(message);
    }

    private TmsDriverSaveReq copyDriverForCertUpdate(TmsDriverVo driver) {
        TmsDriverSaveReq update = new TmsDriverSaveReq();
        update.setDriverId(driver.getDriverId());
        update.setUserId(driver.getUserId());
        update.setDriverType(driver.getDriverType());
        update.setDriverName(driver.getDriverName());
        update.setIdCardNo(driver.getIdCardNo());
        update.setGender(driver.getGender());
        update.setPhone(driver.getPhone());
        update.setLicenseType(driver.getLicenseType());
        update.setDrivingYears(driver.getDrivingYears());
        update.setEmergencyContact(driver.getEmergencyContact());
        update.setEmergencyPhone(driver.getEmergencyPhone());
        update.setCarrierId(driver.getCarrierId());
        update.setCompanyId(driver.getCompanyId());
        update.setCompanyName(driver.getCompanyName());
        update.setAddress(driver.getAddress());
        update.setIdCardFrontUrl(driver.getIdCardFrontUrl());
        update.setIdCardBackUrl(driver.getIdCardBackUrl());
        update.setLicenseFrontUrl(driver.getLicenseFrontUrl());
        update.setLicenseBackUrl(driver.getLicenseBackUrl());
        update.setCertSubmitTime(driver.getCertSubmitTime());
        update.setStatus(driver.getStatus());
        update.setRemark(driver.getRemark());
        return update;
    }

    private TmsDriverVo enrichDriver(TmsDriverVo vo) {
        if (vo == null) {
            return null;
        }
        vo.setCertStatusText(DriverCertStatusEnum.getDescByCode(vo.getCertStatus()));
        return vo;
    }

    /**
     * 社会司机认证写入/更新车辆：提交时 status=待审核，通过后改为空闲。
     */
    private void upsertCertVehicle(Long driverId, TmsDriverCertSubmitReq req, String status) {
        TmsVehicleQuery query = new TmsVehicleQuery();
        query.setDriverId(driverId);
        List<TmsVehicleVo> existing = vehicleService.selectVehicleList(query);
        TmsVehicleSaveReq vehicle = new TmsVehicleSaveReq();
        if (existing != null && !existing.isEmpty()) {
            vehicle.setVehicleId(existing.get(0).getVehicleId());
        }
        vehicle.setPlateNo(req.getPlateNo().trim().toUpperCase());
        vehicle.setVehicleType(req.getVehicleType().trim());
        vehicle.setVehicleLength(req.getVehicleLength().trim());
        vehicle.setVehicleColor(req.getVehicleColor().trim());
        vehicle.setVehicleBrand(StringUtils.isNotEmpty(req.getVehicleBrand()) ? req.getVehicleBrand().trim() : "未知");
        vehicle.setRatedWeight(req.getRatedWeight() != null ? req.getRatedWeight() : new java.math.BigDecimal("0"));
        vehicle.setRatedVolume(req.getRatedVolume());
        vehicle.setManufactureDate(req.getManufactureDate() != null ? req.getManufactureDate() : new Date());
        vehicle.setServiceYears(req.getServiceYears() != null ? req.getServiceYears() : 1);
        vehicle.setVehiclePhotoUrl(req.getVehiclePhotoUrl());
        vehicle.setRoadPermitUrl(StringUtils.trim(req.getRoadPermitUrl()));
        vehicle.setRoadPermitBackUrl(StringUtils.trim(req.getRoadPermitBackUrl()));
        vehicle.setDriverId(driverId);
        vehicle.setCarrierId(null);
        vehicle.setCompanyId(null);
        vehicle.setCompanyName(null);
        vehicle.setStatus(status);
        vehicle.setRemark(VehicleStatusEnum.PENDING_CERT.getCode().equals(status)
                ? "社会司机认证待审车辆"
                : "社会司机认证通过车辆");

        if (!vehicleService.checkPlateNoUnique(vehicle)) {
            throw new ServiceException("车牌号码已存在：" + vehicle.getPlateNo());
        }
        if (vehicle.getVehicleId() == null) {
            vehicleService.insertVehicle(vehicle);
        } else {
            vehicleService.updateVehicle(vehicle);
        }
    }

    /** 审核通过：将司机名下待审车辆改为空闲，方可使用 */
    private void activateCertVehicle(Long driverId) {
        TmsVehicleQuery query = new TmsVehicleQuery();
        query.setDriverId(driverId);
        List<TmsVehicleVo> existing = vehicleService.selectVehicleList(query);
        if (existing == null || existing.isEmpty()) {
            throw new ServiceException("缺少车辆资料，无法审核通过");
        }
        boolean usable = false;
        for (TmsVehicleVo item : existing) {
            if (item == null || item.getVehicleId() == null) {
                continue;
            }
            if (VehicleStatusEnum.IDLE.getCode().equals(item.getStatus())) {
                usable = true;
                continue;
            }
            if (!VehicleStatusEnum.PENDING_CERT.getCode().equals(item.getStatus())) {
                continue;
            }
            TmsVehicleSaveReq vehicle = new TmsVehicleSaveReq();
            vehicle.setVehicleId(item.getVehicleId());
            vehicle.setPlateNo(item.getPlateNo());
            vehicle.setVehicleType(item.getVehicleType());
            vehicle.setVehicleLength(item.getVehicleLength());
            vehicle.setVehicleColor(item.getVehicleColor());
            vehicle.setVehicleBrand(item.getVehicleBrand());
            vehicle.setRatedWeight(item.getRatedWeight());
            vehicle.setRatedVolume(item.getRatedVolume());
            vehicle.setManufactureDate(item.getManufactureDate());
            vehicle.setServiceYears(item.getServiceYears());
            vehicle.setVehiclePhotoUrl(item.getVehiclePhotoUrl());
            vehicle.setRoadPermitUrl(item.getRoadPermitUrl());
            vehicle.setRoadPermitBackUrl(item.getRoadPermitBackUrl());
            vehicle.setRatedPassengers(item.getRatedPassengers());
            vehicle.setManufacturer(item.getManufacturer());
            vehicle.setDriverId(driverId);
            vehicle.setCarrierId(null);
            vehicle.setCompanyId(null);
            vehicle.setCompanyName(null);
            vehicle.setStatus(VehicleStatusEnum.IDLE.getCode());
            vehicle.setRemark("社会司机认证通过车辆");
            vehicleService.updateVehicle(vehicle);
            usable = true;
        }
        if (!usable) {
            throw new ServiceException("缺少可用车辆资料，无法审核通过");
        }
    }
}
