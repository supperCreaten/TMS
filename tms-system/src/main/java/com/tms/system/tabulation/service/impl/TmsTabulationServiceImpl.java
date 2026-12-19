package com.tms.system.tabulation.service.impl;

import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.system.order.domain.enums.CargoReceiveStatus;
import com.tms.system.order.domain.vo.TmsOrderCargoVo;
import com.tms.system.order.mapper.TmsOrderCargoMapper;
import com.tms.system.order.service.ITmsOrderService;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.mapper.TmsDriverMapper;
import com.tms.system.tabulation.domain.dto.TmsTabulationQuery;
import com.tms.system.tabulation.domain.dto.TmsTabulationSaveReq;
import com.tms.system.tabulation.domain.enums.TabulationStatus;
import com.tms.system.tabulation.domain.vo.TmsTabulationVo;
import com.tms.system.tabulation.domain.vo.WaybillStatusCount;
import com.tms.system.tabulation.mapper.TmsTabulationMapper;
import com.tms.system.tabulation.service.ITmsTabulationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;


/**
 * 运单列表 服务实现
 */
@Service
public class TmsTabulationServiceImpl implements ITmsTabulationService {

    /**
     * 订单编号前缀
     */
    private static final String TABULATIONKEY = "YWYD";

    @Autowired
    private TmsTabulationMapper tabulationMapper;

    @Autowired
    private TmsOrderCargoMapper tmsOrderCargoMapper;
    @Autowired
    private TmsDriverMapper driverMapper;
    @Lazy
    @Autowired
    private ITmsOrderService orderService;

    /**
     * 生成订单编号：YWDD + yyyyMMdd + 四位自增
     */
    private void generatTabulationNo(TmsTabulationSaveReq waybill) {
        String prefix = TABULATIONKEY + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String maxNo = tabulationMapper.selectMaxWaybillNoByPrefix(prefix);
        int seq = 1;
        if (StringUtils.isNotEmpty(maxNo) && maxNo.length() >= prefix.length() + 4) {
            try {
                seq = Integer.parseInt(maxNo.substring(prefix.length())) + 1;
            } catch (NumberFormatException e) {
                throw new ServiceException("运单编号格式异常");
            }
        }
        waybill.setWaybillNo(prefix + String.format("%04d", seq));
    }

    /**
     * 根据条件查询运单列表
     *
     * @param query 运单查询条件
     * @return 运单列表
     */
    @Override
    public List<TmsTabulationVo> selectTabulationList(TmsTabulationQuery query) {
        List<TmsTabulationVo> list = tabulationMapper.selectTabulationList(query == null ? new TmsTabulationQuery() : query);
        fillStatusText(list);
        fillCargo(list);
        return list;
    }

    /**
     * 按主键查询运单
     *
     * @param waybillId 运单ID
     * @return 运单信息
     */
    @Override
    public TmsTabulationVo selectTabulationById(Long waybillId) {
        TmsTabulationVo vo = tabulationMapper.selectTabulationById(waybillId);
        if (vo != null) {
            vo.setWaybillStatusText(TabulationStatus.getInfoByCode(vo.getWaybillStatus()));
            fillCargo(List.of(vo));
        }
        return vo;
    }

    /**
     * 新增运单
     *
     * @param waybill 运单保存参数
     * @return 结果
     */
    @Override
    public int insertTabulation(TmsTabulationSaveReq waybill) {
        generatTabulationNo(waybill);
        if (StringUtils.isEmpty(waybill.getWaybillStatus())) {
            waybill.setWaybillStatus(TabulationStatus.PENDING_DISPATCH.getCode());
        }
        return tabulationMapper.insertTabulation(waybill);
    }

    /**
     * 修改运单
     *
     * @param waybill 运单保存参数
     * @return 结果
     */
    @Override
    public int updateTabulation(TmsTabulationSaveReq waybill) {
        if (waybill == null || waybill.getWaybillId() == null) {
            return 0;
        }
        return tabulationMapper.updateTabulation(waybill);
    }

    /**
     * 司机确认发车：待发车 → 运输中
     *
     * @param waybillId 运单ID
     * @param userId 当前登录用户ID
     * @return 更新后的运单
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public TmsTabulationVo departByDriver(Long waybillId, Long userId) {
        if (waybillId == null) {
            throw new ServiceException("运单ID不能为空");
        }
        if (userId == null) {
            throw new ServiceException("未登录");
        }
        TmsTabulationVo detail = tabulationMapper.selectTabulationById(waybillId);
        if (detail == null) {
            throw new ServiceException("运单不存在");
        }
        TmsDriverVo driver = driverMapper.selectDriverByUserId(userId);
        if (driver == null || !Objects.equals(driver.getDriverId(), detail.getDriverId())) {
            throw new ServiceException("无权操作该运单");
        }
        if (!TabulationStatus.PENDING_DEPART.getCode().equals(detail.getWaybillStatus())) {
            throw new ServiceException("当前状态不可确认发车");
        }

        TmsTabulationSaveReq req = new TmsTabulationSaveReq();
        req.setWaybillId(waybillId);
        req.setWaybillStatus(TabulationStatus.IN_TRANSIT.getCode());
        req.setActualShipTime(new Date());
        req.setUpdateBy(SecurityUtils.getUsername());
        int rows = tabulationMapper.updateTabulation(req);
        if (rows <= 0) {
            throw new ServiceException("确认发车失败");
        }
        orderService.syncStatusAfterWaybillDepart(detail.getOrderId());
        return selectTabulationById(waybillId);
    }

    /**
     * 司机确认送达：运输中 → 待客户确认
     *
     * @param waybillId 运单ID
     * @param userId 当前登录用户ID
     * @return 更新后的运单
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public TmsTabulationVo arriveByDriver(Long waybillId, Long userId) {
        if (waybillId == null) {
            throw new ServiceException("运单ID不能为空");
        }
        if (userId == null) {
            throw new ServiceException("未登录");
        }
        TmsTabulationVo detail = tabulationMapper.selectTabulationById(waybillId);
        if (detail == null) {
            throw new ServiceException("运单不存在");
        }
        TmsDriverVo driver = driverMapper.selectDriverByUserId(userId);
        if (driver == null || !Objects.equals(driver.getDriverId(), detail.getDriverId())) {
            throw new ServiceException("无权操作该运单");
        }
        if (!TabulationStatus.IN_TRANSIT.getCode().equals(detail.getWaybillStatus())) {
            throw new ServiceException("当前状态不可确认送达");
        }

        TmsTabulationSaveReq req = new TmsTabulationSaveReq();
        req.setWaybillId(waybillId);
        req.setWaybillStatus(TabulationStatus.PENDING_CONFIRM.getCode());
        req.setActualReceiveTime(new Date());
        req.setUpdateBy(SecurityUtils.getUsername());
        int rows = tabulationMapper.updateTabulation(req);
        if (rows <= 0) {
            throw new ServiceException("确认送达失败");
        }
        orderService.syncStatusAfterWaybillArrive(waybillId, detail.getOrderId());
        return selectTabulationById(waybillId);
    }

    /**
     * 本运单货物全部客户确认后：待客户确认 → 已签收
     *
     * @param waybillId 运单ID
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void markSignedIfAllCargoConfirmed(Long waybillId) {
        if (waybillId == null) {
            return;
        }
        TmsTabulationVo detail = tabulationMapper.selectTabulationById(waybillId);
        if (detail == null) {
            return;
        }
        if (!TabulationStatus.PENDING_CONFIRM.getCode().equals(detail.getWaybillStatus())) {
            return;
        }
        List<TmsOrderCargoVo> cargos = tmsOrderCargoMapper.selectCargoByWaybillIds(List.of(waybillId));
        if (cargos == null || cargos.isEmpty()) {
            return;
        }
        boolean allConfirmed = true;
        for (TmsOrderCargoVo cargo : cargos) {
            String rs = cargo.getReceiveStatus();
            if (!CargoReceiveStatus.CONFIRMED.getCode().equals(rs)) {
                allConfirmed = false;
                break;
            }
        }
        if (!allConfirmed) {
            return;
        }
        TmsTabulationSaveReq req = new TmsTabulationSaveReq();
        req.setWaybillId(waybillId);
        req.setWaybillStatus(TabulationStatus.SIGNED.getCode());
        req.setUpdateBy(SecurityUtils.getUsername());
        tabulationMapper.updateTabulation(req);
    }

    /**
     * 批量删除运单
     *
     * @param waybillIds 运单ID数组
     * @return 结果
     */
    @Override
    public int deleteTabulationByIds(Long[] waybillIds) {
        if (waybillIds == null || waybillIds.length == 0) {
            return 0;
        }
        return tabulationMapper.deleteTabulationByIds(waybillIds);
    }

    /**
     * 统计系统用户是否已有待发车或运输中的运单
     *
     * @param userId 系统用户ID
     * @return 占用运单数量
     */
    @Override
    public int countOccupiedByUserId(Long userId) {
        if (userId == null) {
            return 0;
        }
        return tabulationMapper.countOccupiedByUserId(userId, TabulationStatus.occupiedCodes());
    }

    /**
     * 查询当前被待发车、运输中运单占用的司机ID列表
     *
     * @return 司机ID列表
     */
    @Override
    public List<Long> selectOccupiedDriverIds() {
        List<Long> ids = tabulationMapper.selectOccupiedDriverIds(TabulationStatus.occupiedCodes());
        return ids == null ? List.of() : ids;
    }

    /** 一张运单可能装多件货，名称拼接，数量和重量合计 */
    private void fillCargo(List<TmsTabulationVo> list) {
        com.github.pagehelper.PageHelper.clearPage();
        if (list == null || list.isEmpty()) {
            return;
        }
        List<Long> waybillIds = list.stream().map(TmsTabulationVo::getWaybillId).filter(Objects::nonNull).toList();
        if (waybillIds.isEmpty()) {
            return;
        }
        List<TmsOrderCargoVo> cargos = tmsOrderCargoMapper.selectCargoByWaybillIds(waybillIds);
        if (cargos == null || cargos.isEmpty()) {
            return;
        }
        Map<Long, List<TmsOrderCargoVo>> grouped = cargos.stream()
                .filter(cargo -> cargo.getWaybillId() != null)
                .collect(Collectors.groupingBy(TmsOrderCargoVo::getWaybillId, LinkedHashMap::new, Collectors.toList()));
        for (TmsTabulationVo vo : list) {
            List<TmsOrderCargoVo> lines = grouped.get(vo.getWaybillId());
            if (lines == null || lines.isEmpty()) {
                continue;
            }
            vo.setCargoList(lines);
            vo.setCargoName(lines.stream().map(TmsOrderCargoVo::getCargoName).filter(StringUtils::isNotEmpty)
                    .collect(Collectors.joining("、")));
            vo.setCargoQuantity(lines.stream().map(TmsOrderCargoVo::getQuantity).filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add));
            vo.setCargoWeight(lines.stream().map(TmsOrderCargoVo::getWeight).filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add));
        }
    }

    private void fillStatusText(List<TmsTabulationVo> list) {
        if (list == null || list.isEmpty()) {
            return;
        }
        for (TmsTabulationVo vo : list) {
            if (vo != null) {
                vo.setWaybillStatusText(TabulationStatus.getInfoByCode(vo.getWaybillStatus()));
            }
        }
    }

    @Override
    public Map<String, String> countFormWaybillStatus() {
        Map<String, WaybillStatusCount> raw = tabulationMapper.countFormWaybillStatus();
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

    @Override
    public Map<String, String> countDriverWaybillStatus(Long driverId) {
        Map<String, String> result = new LinkedHashMap<>();
        if (driverId == null) {
            return result;
        }
        Map<String, WaybillStatusCount> raw = tabulationMapper.countFormWaybillStatusByDriverId(driverId);
        if (raw != null && !raw.isEmpty()) {
            raw.forEach((status, row) -> {
                if (status == null) {
                    return;
                }
                Long count = row == null ? null : row.getCount();
                result.put(status, count == null ? "0" : String.valueOf(count));
            });
        }
        result.put("signed_today", String.valueOf(tabulationMapper.countSignedTodayByDriverId(driverId)));
        return result;
    }
}
