package com.tms.system.order.service.impl;

import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;
import com.tms.system.contract.mapper.TmsCsgnContractMapper;
import com.tms.system.contract.service.TmsCsgnContractService;
import com.tms.system.order.domain.dto.*;
import com.tms.system.order.domain.enums.OrderStatus;
import com.tms.system.order.domain.vo.TmsOrderCargoVo;
import com.tms.system.order.domain.vo.TmsOrderTakeResultVo;
import com.tms.system.order.domain.vo.TmsOrderVo;
import com.tms.system.order.mapper.TmsOrderCargoMapper;
import com.tms.system.order.mapper.TmsOrderMapper;
import com.tms.system.order.service.ITmsOrderService;
import com.tms.system.resource.domain.dto.TmsDriverQuery;
import com.tms.system.resource.domain.enums.DriverStatusEnum;
import com.tms.system.resource.domain.enums.VehicleStatusEnum;
import com.tms.system.resource.domain.vo.TmsCarrierVo;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.domain.vo.TmsVehicleVo;
import com.tms.system.resource.mapper.TmsCarrierMapper;
import com.tms.system.resource.mapper.TmsDriverMapper;
import com.tms.system.resource.mapper.TmsVehicleMapper;
import com.tms.system.system.service.OrgAccessService;
import com.tms.system.tabulation.domain.dto.TmsTabulationSaveReq;
import com.tms.system.tabulation.domain.enums.TabulationStatus;
import com.tms.system.tabulation.service.ITmsTabulationService;
import org.jspecify.annotations.NonNull;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 订单 业务层处理
 */
@Service
public class TmsOrderServiceImpl implements ITmsOrderService {

    /**
     * 订单编号前缀
     */
    private static final String ORDERKEY = "YWDD";

    @Autowired
    private TmsOrderMapper tmsOrderMapper;

    @Autowired
    private OrgAccessService orgAccessService;

    @Autowired
    private TmsCsgnContractMapper csgnContractMapper;

    @Autowired
    private TmsOrderCargoMapper tmsOrderCargoMapper;

    @Autowired
    private TmsCsgnContractService contractService;

    @Autowired
    private TmsCarrierMapper carrierMapper;

    @Autowired
    private TmsVehicleMapper vehicleMapper;

    @Autowired
    private TmsDriverMapper driverMapper;

    @Autowired
    private ITmsTabulationService tabulationService;

    private static @NonNull TmsCsgnContractSaveDTO createTmsCsgnContractSaveDTO(TmsOrderVo tmsOrderVo) {
        TmsCsgnContractSaveDTO tmsCsgnContractSaveDTO = new TmsCsgnContractSaveDTO();
        tmsCsgnContractSaveDTO.setOrderId(tmsOrderVo.getOrderId());
        tmsCsgnContractSaveDTO.setOrderNo(tmsOrderVo.getOrderNo());
        tmsCsgnContractSaveDTO.setPartyA(StringUtils.isNotEmpty(tmsOrderVo.getCustomerName())
                ? tmsOrderVo.getCustomerName() : "-");
        tmsCsgnContractSaveDTO.setPartyB(StringUtils.isNotEmpty(tmsOrderVo.getCarrierName())
                ? tmsOrderVo.getCarrierName() : "-");
        BigDecimal amount = tmsOrderVo.getCustomerQuote() != null ? tmsOrderVo.getCustomerQuote() : BigDecimal.ZERO;
        tmsCsgnContractSaveDTO.setContractAmount(amount);
        tmsCsgnContractSaveDTO.setCustomerQuote(tmsOrderVo.getCustomerQuote());
        Date endTime = tmsOrderVo.getExpectArriveTime();
        if (endTime == null) {
            endTime = new Date(System.currentTimeMillis() + TimeUnit.DAYS.toMillis(7));
        }
        tmsCsgnContractSaveDTO.setContractEndTime(endTime);
        return tmsCsgnContractSaveDTO;
    }

    /**
     * 生成订单编号：YWDD + yyyyMMdd + 四位自增
     */
    private String generateOrderNo() {
        String prefix = ORDERKEY + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String maxNo = tmsOrderMapper.selectMaxOrderNoByPrefix(prefix);
        int seq = 1;
        if (StringUtils.isNotEmpty(maxNo) && maxNo.length() >= prefix.length() + 4) {
            try {
                seq = Integer.parseInt(maxNo.substring(prefix.length())) + 1;
            } catch (NumberFormatException ignored) {
                throw new SecurityException(ignored);
            }
        }
        return prefix + String.format("%04d", seq);
    }

    /**
     * 分页查询订单列表。
     * 客户：仅本公司订单；承运商：本公司已接单 + 未接单池；平台：全量。
     */
    @Override
    public List<TmsOrderVo> selectPageQuery(TmsOrderQuery orderQuery) {
        TmsOrderQuery safeQuery = orderQuery == null ? new TmsOrderQuery() : orderQuery;
        orgAccessService.applyCustomerCarrierScope(safeQuery);
        if (safeQuery.getCarrierId() != null) {
            safeQuery.setIncludeUnassignedPending(Boolean.TRUE);
        }
        List<TmsOrderVo> list = tmsOrderMapper.selectOrderList(safeQuery);
        fillCargoAgg(list);
        return list;
    }

    /**
     * 详情已有货物明细时，内存汇总件数/重量
     */
    private void fillTotalsFromCargoList(TmsOrderVo order, List<TmsOrderCargoVo> cargoList) {
        BigDecimal totalQuantity = BigDecimal.ZERO;
        BigDecimal totalWeight = BigDecimal.ZERO;
        String cargoType = null;
        if (cargoList != null) {
            for (TmsOrderCargoVo cargo : cargoList) {
                if (cargo == null) {
                    continue;
                }
                if (cargoType == null) {
                    cargoType = cargo.getCargoType();
                }
                if (cargo.getQuantity() != null) {
                    totalQuantity = totalQuantity.add(cargo.getQuantity());
                }
                if (cargo.getWeight() != null) {
                    totalWeight = totalWeight.add(cargo.getWeight());
                }
            }
        }
        order.setTotalQuantity(totalQuantity);
        order.setTotalWeight(totalWeight);
        order.setCargoType(cargoType);
    }

    /**
     * 分页后按本页 orderId 批量回填货物汇总，避免列表 SQL 全表聚合
     */
    private void fillCargoAgg(List<TmsOrderVo> list) {
        if (list == null || list.isEmpty()) {
            return;
        }
        List<Long> orderIds = list.stream()
                .map(TmsOrderVo::getOrderId)
                .filter(Objects::nonNull)
                .distinct()
                .collect(Collectors.toList());
        if (orderIds.isEmpty()) {
            return;
        }
        Map<Long, TmsOrderCargoVo> aggMap = tmsOrderCargoMapper.selectCargoAggByOrderIds(orderIds).stream()
                .filter(Objects::nonNull)
                .filter(item -> item.getOrderId() != null)
                .collect(Collectors.toMap(TmsOrderCargoVo::getOrderId, Function.identity(), (a, b) -> a));
        for (TmsOrderVo order : list) {
            TmsOrderCargoVo agg = aggMap.get(order.getOrderId());
            if (agg == null) {
                order.setTotalQuantity(BigDecimal.ZERO);
                order.setTotalWeight(BigDecimal.ZERO);
                continue;
            }
            order.setTotalQuantity(agg.getQuantity() != null ? agg.getQuantity() : BigDecimal.ZERO);
            order.setTotalWeight(agg.getWeight() != null ? agg.getWeight() : BigDecimal.ZERO);
            order.setCargoType(agg.getCargoType());
        }
    }

    /**
     * 新增订单：生成单号、写主表、批量写货物
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void insertOrder(TmsOrderSaveReq orderSaveReq) {

        try {
            List<TmsOrderCargoSaveReq> cargoList = orderSaveReq.getCargoList();
            if (cargoList == null || cargoList.isEmpty()) {
                throw new SecurityException("请至少添加一条货物信息");
            }
            String orderNo = generateOrderNo();
            orderSaveReq.setOrderNo(orderNo);
            tmsOrderMapper.insertOrder(orderSaveReq);
            Long orderId = orderSaveReq.getOrderId();
            for (TmsOrderCargoSaveReq cargo : cargoList) {
                cargo.setOrderId(orderId);
            }
            tmsOrderCargoMapper.batchInsertCargo(cargoList);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    /**
     * 修改订单：更新主表、批量更新货物
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateOrder(TmsOrderSaveReq orderSaveReq) {
        try {

            Long orderId = orderSaveReq.getOrderId();
            if (orderId == null) {
                throw new RuntimeException("主键ID不能为空");
            }
            List<TmsOrderCargoSaveReq> cargoList = orderSaveReq.getCargoList();
            if (cargoList == null || cargoList.isEmpty()) {
                throw new SecurityException("请至少添加一条货物信息");
            }
            tmsOrderMapper.updateOrder(orderSaveReq);
            tmsOrderCargoMapper.batchUpdateCargo(cargoList);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    /**
     * 根据主键id获取订单详情
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public TmsOrderVo selectOrderById(Long orderId) {
        try {
            if (orderId == null) {
                throw new RuntimeException("主键ID不能为空");
            }
            TmsOrderVo orderVos = tmsOrderMapper.selectOrderById(orderId);
            List<TmsOrderCargoVo> cargoList = tmsOrderCargoMapper.selectCargoListByOrderId(orderId);
            orderVos.setCargoList(cargoList);
            fillTotalsFromCargoList(orderVos, cargoList);
            return orderVos;
        } catch (Exception e) {
            throw new RuntimeException(e);
        }

    }

    @Override
    public void deleteBatchById(List<Long> orderIds) {
        if (orderIds == null || orderIds.isEmpty()) {
            throw new RuntimeException("主键id集合不能为空");
        }
        tmsOrderMapper.deleteOrderByIds(orderIds);
        tmsOrderCargoMapper.deleteCargoByOrderIds(orderIds);
    }

    private void insertCsgnContract(TmsOrderVo tmsOrderVo, TmsCsgnContractVO tmsCsgnContractVO) {
        if (tmsCsgnContractVO == null) {
            contractService.insertCsgnContract(createTmsCsgnContractSaveDTO(tmsOrderVo));
            return;
        }
        csgnContractMapper.restoreCsgnContractById(tmsCsgnContractVO.getId());
    }

    private void deleteCsgnContract(TmsCsgnContractVO tmsCsgnContractVO) {
        if (tmsCsgnContractVO == null || tmsCsgnContractVO.getId() == null) {
            return;
        }
        csgnContractMapper.deleteCsgnContractById(tmsCsgnContractVO.getId());
    }

    /**
     * 接单 / 取消接单。
     * <p>接单：跳过已接单；仅对待接单更新状态、写入当前公司为承运商并创建/恢复合同；不强制校验承运商主数据。</p>
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public TmsOrderTakeResultVo takeOrderByIds(String type, List<Long> orderIds) {
        if (orderIds == null || orderIds.isEmpty()) {
            throw new ServiceException("请选择订单");
        }
        boolean isTake = Objects.equals(type, "take");
        if (!isTake && !Objects.equals(type, "cancel")) {
            throw new ServiceException("类型不正确");
        }

        List<TmsOrderVo> orders = tmsOrderMapper.selectOrderByIds(orderIds);
        Map<Long, TmsOrderVo> orderMap = orders.stream()
                .filter(Objects::nonNull)
                .collect(Collectors.toMap(TmsOrderVo::getOrderId, Function.identity(), (a, b) -> a));

        TmsOrderTakeResultVo result = new TmsOrderTakeResultVo();
        List<Long> actionableIds = new ArrayList<>();

        for (Long orderId : orderIds) {
            TmsOrderVo order = orderMap.get(orderId);
            if (order == null) {
                result.getSkippedOrderNos().add(String.valueOf(orderId));
                continue;
            }
            String orderNo = StringUtils.isNotEmpty(order.getOrderNo()) ? order.getOrderNo() : String.valueOf(orderId);
            if (isTake) {
                if (OrderStatus.ACCEPTED.getCode().equals(order.getOrderStatus())
                        || order.getCarrierId() != null) {
                    result.getAlreadyAcceptedOrderNos().add(orderNo);
                    continue;
                }
                if (!OrderStatus.PENDING_ACCEPT.getCode().equals(order.getOrderStatus())) {
                    result.getSkippedOrderNos().add(orderNo);
                    continue;
                }
                actionableIds.add(orderId);
            } else {
                if (!OrderStatus.ACCEPTED.getCode().equals(order.getOrderStatus())) {
                    result.getSkippedOrderNos().add(orderNo);
                    continue;
                }
                actionableIds.add(orderId);
            }
        }

        if (!actionableIds.isEmpty()) {
            Long companyId = null;
            String carrierName = null;
            if (isTake) {
                // 接单只绑定当前登录公司 ID，不强制校验承运商主数据是否存在
                companyId = SecurityUtils.getCompanyId();
                if (companyId == null) {
                    throw new ServiceException("当前账号未绑定公司，无法接单");
                }
                TmsCarrierVo carrier = carrierMapper.selectCarrierById(companyId);
                if (carrier != null) {
                    carrierName = carrier.getCarrierName();
                }
            }

            TmsOrderTakeReq orderTakeReq = new TmsOrderTakeReq();
            orderTakeReq.setOrderIds(actionableIds);
            orderTakeReq.setOrderStatus(isTake ? OrderStatus.ACCEPTED.getCode() : OrderStatus.PENDING_ACCEPT.getCode());
            orderTakeReq.setCarrierId(companyId);
            tmsOrderMapper.takeOrderByIds(orderTakeReq);

            Map<Long, TmsCsgnContractVO> contractMap = csgnContractMapper.selectCsgnContractByOrderIds(actionableIds)
                    .stream()
                    .filter(Objects::nonNull)
                    .filter(item -> item.getOrderId() != null)
                    .collect(Collectors.toMap(TmsCsgnContractVO::getOrderId, Function.identity(), (a, b) -> a));

            for (Long orderId : actionableIds) {
                TmsOrderVo order = orderMap.get(orderId);
                String orderNo = StringUtils.isNotEmpty(order.getOrderNo()) ? order.getOrderNo() : String.valueOf(orderId);
                TmsCsgnContractVO contract = contractMap.get(orderId);
                if (isTake) {
                    order.setCarrierId(companyId);
                    order.setCarrierName(carrierName);
                    insertCsgnContract(order, contract);
                } else {
                    deleteCsgnContract(contract);
                }
                result.getSuccessOrderNos().add(orderNo);
            }
        }

        result.setMessage(buildTakeMessage(isTake, result));
        if (result.getSuccessOrderNos().isEmpty()
                && result.getAlreadyAcceptedOrderNos().isEmpty()
                && result.getSkippedOrderNos().isEmpty()) {
            throw new ServiceException("没有可处理的订单");
        }
        if (isTake && result.getSuccessOrderNos().isEmpty() && !result.getAlreadyAcceptedOrderNos().isEmpty()
                && result.getSkippedOrderNos().isEmpty()) {
            // 全部已接单：仍返回结果，由前端用 warning 提示，不抛错打断
            return result;
        }
        if (result.getSuccessOrderNos().isEmpty() && result.getAlreadyAcceptedOrderNos().isEmpty()) {
            throw new ServiceException(result.getMessage());
        }
        return result;
    }

    private String buildTakeMessage(boolean isTake, TmsOrderTakeResultVo result) {
        StringBuilder sb = new StringBuilder();
        if (isTake) {
            if (!result.getSuccessOrderNos().isEmpty()) {
                sb.append("成功接单 ").append(result.getSuccessOrderNos().size()).append(" 单");
                if (result.getSuccessOrderNos().size() <= 5) {
                    sb.append("（").append(String.join("、", result.getSuccessOrderNos())).append("）");
                }
                sb.append("，已生成合同");
            }
            if (!result.getAlreadyAcceptedOrderNos().isEmpty()) {
                if (sb.length() > 0) {
                    sb.append("；");
                }
                sb.append("以下订单已被接单，已跳过：")
                        .append(String.join("、", result.getAlreadyAcceptedOrderNos()));
            }
            if (!result.getSkippedOrderNos().isEmpty()) {
                if (sb.length() > 0) {
                    sb.append("；");
                }
                sb.append("以下订单状态不可接单，已跳过：")
                        .append(String.join("、", result.getSkippedOrderNos()));
            }
            if (sb.length() == 0) {
                sb.append("没有可接单的订单");
            }
        } else {
            if (!result.getSuccessOrderNos().isEmpty()) {
                sb.append("成功取消接单 ").append(result.getSuccessOrderNos().size()).append(" 单");
            }
            if (!result.getSkippedOrderNos().isEmpty()) {
                if (sb.length() > 0) {
                    sb.append("；");
                }
                sb.append("以下订单不可取消接单，已跳过：")
                        .append(String.join("、", result.getSkippedOrderNos()));
            }
            if (sb.length() == 0) {
                sb.append("没有可取消接单的订单");
            }
        }
        return sb.toString();
    }
    @Override
    public List<Long> selectOccupiedDriverIds() {
        return tabulationService.selectOccupiedDriverIds();
    }

    @Override
    public List<TmsDriverVo> selectAvailableDrivers(TmsDriverQuery query) {
        TmsDriverQuery safeQuery = query == null ? new TmsDriverQuery() : query;
        safeQuery.setStatus("0");
        safeQuery.setExcludeOccupied(Boolean.TRUE);
        return driverMapper.selectDriverList(safeQuery);
    }

    /**
     * 派车：一辆车一名司机生成一张运单。多件货物选了同一辆车，就装在这张运单上。
     * 只把实际司机写到运单上，不改车辆档案的绑定司机。
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void dispatchVehicles(TmsOrderDispatchVehiclesReq dispatchVehiclesReq) {
        Long orderId = dispatchVehiclesReq.getOrderId();
        if (orderId == null) {
            throw new ServiceException("订单id不能为空");
        }
        List<TmsOrderCargoSaveReq> cargoList = dispatchVehiclesReq.getCargoList();
        if (cargoList == null || cargoList.isEmpty()) {
            throw new ServiceException("货物明细不能为空");
        }
        TmsOrderVo order = tmsOrderMapper.selectOrderById(orderId);
        if (order == null) {
            throw new ServiceException("订单不存在");
        }
        if (!OrderStatus.ACCEPTED.getCode().equals(order.getOrderStatus())) {
            throw new ServiceException("只有已接单的订单可以派车");
        }
        Set<Long> orderCargoIds = tmsOrderCargoMapper.selectCargoListByOrderId(orderId).stream()
                .map(TmsOrderCargoVo::getCargoId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        List<DispatchAssignment> assignments = new ArrayList<>();
        Map<String, Long> driverByVehicle = new LinkedHashMap<>();
        Map<Long, String> vehicleByDriver = new LinkedHashMap<>();
        for (TmsOrderCargoSaveReq cargo : cargoList) {
            DispatchAssignment assignment = resolveAssignment(cargo, orderCargoIds);
            String vehicleKey = String.valueOf(assignment.vehicle.getVehicleId());
            Long driverId = assignment.driver.getDriverId();
            Long boundDriver = driverByVehicle.putIfAbsent(vehicleKey, driverId);
            if (boundDriver != null && !boundDriver.equals(driverId)) {
                throw new ServiceException(String.format("车辆「%s」本趟只能指定一名司机", plateOf(assignment.vehicle)));
            }
            String boundVehicle = vehicleByDriver.putIfAbsent(driverId, vehicleKey);
            if (boundVehicle != null && !boundVehicle.equals(vehicleKey)) {
                throw new ServiceException(String.format("司机「%s」不能同时派给多辆车", assignment.driver.getDriverName()));
            }
            assignments.add(assignment);
        }

        Map<String, List<DispatchAssignment>> groups = new LinkedHashMap<>();
        for (DispatchAssignment assignment : assignments) {
            groups.computeIfAbsent(String.valueOf(assignment.vehicle.getVehicleId()), key -> new ArrayList<>())
                    .add(assignment);
        }
        List<String> waybillNos = new ArrayList<>();
        for (List<DispatchAssignment> group : groups.values()) {
            DispatchAssignment first = group.get(0);
            TmsTabulationSaveReq waybill = new TmsTabulationSaveReq();
            waybill.setOrderId(order.getOrderId());
            waybill.setOrderNo(order.getOrderNo());
            waybill.setWaybillStatus(TabulationStatus.PENDING_DEPART.getCode());
            waybill.setDriverId(first.driver.getDriverId());
            waybill.setDriverName(first.driver.getDriverName());
            waybill.setDriverPhone(first.driver.getPhone());
            waybill.setPlateNo(first.vehicle.getPlateNo());
            waybill.setVehicleId(String.valueOf(first.vehicle.getVehicleId()));
            tabulationService.insertTabulation(waybill);
            if (waybill.getWaybillId() == null) {
                throw new ServiceException("运单生成失败");
            }
            for (DispatchAssignment assignment : group) {
                tmsOrderCargoMapper.updateCargoDispatch(assignment.cargo.getCargoId(),
                        String.valueOf(assignment.vehicle.getVehicleId()), waybill.getWaybillId());
            }
            waybillNos.add(waybill.getWaybillNo());
        }

        TmsOrderSaveReq orderSaveReq = new TmsOrderSaveReq();
        orderSaveReq.setOrderId(orderId);
        orderSaveReq.setOrderStatus(OrderStatus.PENDING_DEPART.getCode());
        orderSaveReq.setWaybillNo(String.join(",", waybillNos));
        tmsOrderMapper.updateOrder(orderSaveReq);
    }

    private DispatchAssignment resolveAssignment(TmsOrderCargoSaveReq cargo, Set<Long> orderCargoIds) {
        if (cargo.getCargoId() == null || !orderCargoIds.contains(cargo.getCargoId())) {
            throw new ServiceException("货物不属于该订单");
        }
        if (StringUtils.isEmpty(cargo.getVehicleId())) {
            throw new ServiceException("请选择车辆");
        }
        Long vehicleId;
        try {
            vehicleId = Long.valueOf(cargo.getVehicleId());
        } catch (NumberFormatException ex) {
            throw new ServiceException("车辆不正确");
        }
        TmsVehicleVo vehicle = vehicleMapper.selectVehicleById(vehicleId);
        if (vehicle == null) {
            throw new ServiceException("车辆不存在");
        }
        if (!VehicleStatusEnum.IDLE.getCode().equals(vehicle.getStatus())) {
            throw new ServiceException(String.format("车辆「%s」当前不是空闲状态", plateOf(vehicle)));
        }
        Long driverId = cargo.getDriverId() != null ? cargo.getDriverId() : vehicle.getDriverId();
        if (driverId == null) {
            throw new ServiceException(String.format("车辆「%s」未指定本趟司机", plateOf(vehicle)));
        }
        TmsDriverVo driver = driverMapper.selectDriverById(driverId);
        if (driver == null) {
            throw new ServiceException("司机不存在");
        }
        if (!DriverStatusEnum.IDLE.getCode().equals(driver.getStatus())) {
            throw new ServiceException(String.format("司机「%s」当前不是空闲状态，请另选司机", driver.getDriverName()));
        }
        if (tabulationService.countOccupiedByDriverId(driverId) > 0) {
            throw new ServiceException(String.format("司机「%s」已有待发车或运输中的运单，请另选司机", driver.getDriverName()));
        }
        return new DispatchAssignment(cargo, vehicle, driver);
    }

    private static String plateOf(TmsVehicleVo vehicle) {
        return StringUtils.isNotEmpty(vehicle.getPlateNo()) ? vehicle.getPlateNo() : String.valueOf(vehicle.getVehicleId());
    }

    private static final class DispatchAssignment {
        private final TmsOrderCargoSaveReq cargo;
        private final TmsVehicleVo vehicle;
        private final TmsDriverVo driver;

        private DispatchAssignment(TmsOrderCargoSaveReq cargo, TmsVehicleVo vehicle, TmsDriverVo driver) {
            this.cargo = cargo;
            this.vehicle = vehicle;
            this.driver = driver;
        }
    }
}
