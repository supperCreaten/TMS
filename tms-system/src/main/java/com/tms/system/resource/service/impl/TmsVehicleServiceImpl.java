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
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.poi.ExcelImportCommitResult;
import com.tms.common.utils.poi.ExcelImportHelper;
import com.tms.common.utils.poi.ExcelUtil;
import com.tms.system.resource.domain.dto.TmsVehicleQuery;
import com.tms.system.resource.domain.dto.TmsVehicleSaveReq;
import com.tms.system.resource.domain.vo.TmsCarrierVo;
import com.tms.system.resource.domain.vo.TmsVehicleVo;
import com.tms.system.resource.mapper.TmsCarrierMapper;
import com.tms.system.resource.mapper.TmsVehicleMapper;
import com.tms.system.resource.service.ITmsVehicleService;

/**
 * 车辆 业务层处理
 */
@Service
public class TmsVehicleServiceImpl implements ITmsVehicleService {
    @Autowired
    private TmsVehicleMapper vehicleMapper;
    @Autowired
    private TmsCarrierMapper carrierMapper;

    /**
     * 查询车辆列表
     *
     * @param query 查询条件
     * @return 车辆列表
     */
    @Override
    public List<TmsVehicleVo> selectVehicleList(TmsVehicleQuery query) {
        return vehicleMapper.selectVehicleList(query == null ? new TmsVehicleQuery() : query);
    }

    /**
     * 按主键查询车辆
     *
     * @param vehicleId 车辆ID
     * @return 车辆信息
     */
    @Override
    public TmsVehicleVo selectVehicleById(Long vehicleId) {
        return vehicleMapper.selectVehicleById(vehicleId);
    }

    /**
     * 校验车牌号唯一
     *
     * @param req 车辆参数
     * @return true=唯一
     */
    @Override
    public boolean checkPlateNoUnique(TmsVehicleSaveReq req) {
        long id = req.getVehicleId() == null ? -1L : req.getVehicleId();
        TmsVehicleVo info = vehicleMapper.checkPlateNoUnique(req.getPlateNo());
        return info == null || info.getVehicleId().longValue() == id;
    }

    /**
     * 新增车辆
     *
     * @param req 车辆参数
     * @return 影响行数
     */
    @Override
    public int insertVehicle(TmsVehicleSaveReq req) {
        if (StringUtils.isEmpty(req.getStatus())) {
            req.setStatus("0");
        }
        fillCompanyByCarrier(req);
        req.setVehicleNo(generateVehicleNo());
        return vehicleMapper.insertVehicle(req);
    }

    /**
     * 修改车辆
     *
     * @param req 车辆参数
     * @return 影响行数
     */
    @Override
    public int updateVehicle(TmsVehicleSaveReq req) {
        fillCompanyByCarrier(req);
        return vehicleMapper.updateVehicle(req);
    }

    /**
     * 按公司/承运商回填字段（承运商场景下 companyId = carrierId）
     */
    private void fillCompanyByCarrier(TmsVehicleSaveReq req) {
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
     * 批量删除车辆
     *
     * @param vehicleIds 车辆ID数组
     * @return 影响行数
     */
    @Override
    public int deleteVehicleByIds(Long[] vehicleIds) {
        if (vehicleIds == null || vehicleIds.length == 0) {
            return 0;
        }
        return vehicleMapper.deleteVehicleByIds(vehicleIds);
    }

    /**
     * 导入车辆
     *
     * @param file 导入文件
     * @param partialCommit true=部分校验通过入库；false=全部通过才入库
     * @param operName 操作人
     * @return 导入结果
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public ExcelImportCommitResult importVehicle(MultipartFile file, boolean partialCommit, String operName) {
        if (file == null || file.isEmpty()) {
            throw new ServiceException("导入文件不能为空");
        }
        try {
            byte[] fileBytes = file.getBytes();
            ExcelUtil<TmsVehicleVo> util = new ExcelUtil<>(TmsVehicleVo.class);
            List<TmsVehicleVo> vos = util.importExcel(new ByteArrayInputStream(fileBytes));
            if (vos == null || vos.isEmpty()) {
                throw new ServiceException("导入车辆数据不能为空");
            }

            Map<Integer, String> errors = new LinkedHashMap<>();
            List<TmsVehicleSaveReq> toInsert = new ArrayList<>();
            Set<String> pendingPlates = new HashSet<>();

            List<String> importPlates = new ArrayList<>();
            for (TmsVehicleVo vo : vos) {
                if (vo != null && StringUtils.isNotEmpty(vo.getPlateNo())) {
                    importPlates.add(vo.getPlateNo());
                }
            }
            Set<String> existingPlates = importPlates.isEmpty()
                    ? new HashSet<>()
                    : new HashSet<>(vehicleMapper.selectExistingPlateNos(importPlates));

            for (int i = 0; i < vos.size(); i++) {
                int sheetRow = i + 1;
                TmsVehicleVo vo = vos.get(i);
                List<String> messages = new ArrayList<>();
                String validateMsg = ExcelImportHelper.validateRow(vo, TmsVehicleVo.class);
                if (StringUtils.isNotEmpty(validateMsg)) {
                    messages.add(validateMsg);
                }
                TmsVehicleSaveReq req = fromImportVo(vo);
                if (StringUtils.isEmpty(req.getStatus())) {
                    req.setStatus("0");
                }
                String plateNo = req.getPlateNo();
                if (StringUtils.isNotEmpty(plateNo)) {
                    if (pendingPlates.contains(plateNo)) {
                        messages.add("导入文件中车牌号码重复");
                    } else if (existingPlates.contains(plateNo)) {
                        messages.add("车牌号码「" + plateNo + "」已存在");
                    }
                }
                if (!messages.isEmpty()) {
                    errors.put(sheetRow, String.join("；", messages));
                    continue;
                }
                pendingPlates.add(plateNo);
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
                int nextSeq = nextVehicleSeq();
                String prefix = "CL" + new SimpleDateFormat("yyyyMMdd").format(new Date());
                for (TmsVehicleSaveReq item : toInsert) {
                    fillCompanyByCarrier(item);
                    if (StringUtils.isEmpty(item.getStatus())) {
                        item.setStatus("0");
                    }
                    item.setVehicleNo(prefix + String.format("%04d", nextSeq++));
                }
                vehicleMapper.batchInsertVehicle(toInsert);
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
            throw new ServiceException("导入车辆失败：" + e.getMessage());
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
            return "车辆导入错误明细.xlsx";
        }
        int dot = originalName.lastIndexOf('.');
        String prefix = dot > 0 ? originalName.substring(0, dot) : originalName;
        return prefix + "_错误明细.xlsx";
    }

    /** 生成车辆编号：CL + yyyyMMdd + 4位序号 */
    private String generateVehicleNo() {
        String prefix = "CL" + new SimpleDateFormat("yyyyMMdd").format(new Date());
        return prefix + String.format("%04d", nextVehicleSeq());
    }

    /** 取当天下一个车辆序号（导入批量时只查一次 max） */
    private int nextVehicleSeq() {
        String prefix = "CL" + new SimpleDateFormat("yyyyMMdd").format(new Date());
        String maxNo = vehicleMapper.selectMaxVehicleNoByPrefix(prefix);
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
    private static TmsVehicleSaveReq fromImportVo(TmsVehicleVo vo) {
        TmsVehicleSaveReq req = new TmsVehicleSaveReq();
        if (vo == null) {
            return req;
        }
        req.setPlateNo(vo.getPlateNo());
        req.setVehicleType(vo.getVehicleType());
        req.setVehicleLength(vo.getVehicleLength());
        req.setRatedPassengers(vo.getRatedPassengers());
        req.setVehicleColor(vo.getVehicleColor());
        req.setVehicleBrand(vo.getVehicleBrand());
        req.setRatedVolume(vo.getRatedVolume());
        req.setRatedWeight(vo.getRatedWeight());
        req.setManufactureDate(vo.getManufactureDate());
        req.setServiceYears(vo.getServiceYears());
        req.setManufacturer(vo.getManufacturer());
        req.setStatus(vo.getStatus());
        req.setRemark(vo.getRemark());
        return req;
    }
}
