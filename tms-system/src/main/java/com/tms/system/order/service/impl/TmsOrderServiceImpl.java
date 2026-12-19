package com.tms.system.order.service.impl;

import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;
import com.tms.system.contract.mapper.TmsCsgnContractMapper;
import com.tms.system.contract.service.TmsCsgnContractService;
import com.tms.system.order.domain.dto.*;
import com.tms.system.order.domain.enums.CargoReceiveStatus;
import com.tms.system.order.domain.enums.OrderStatus;
import com.tms.system.order.domain.vo.OrderStatusCount;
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
import com.tms.system.tabulation.domain.dto.TmsTabulationQuery;
import com.tms.system.tabulation.domain.dto.TmsTabulationSaveReq;
import com.tms.system.tabulation.domain.enums.TabulationStatus;
import com.tms.system.tabulation.domain.vo.TmsTabulationVo;
import com.tms.system.tabulation.service.ITmsTabulationService;
import com.github.pagehelper.PageHelper;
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

    /**
     * 根据订单构建托运合同保存参数
     *
     * @param tmsOrderVo 订单信息
     * @return 合同保存参数
     */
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
     * 生成订单编号
     * <p>规则：YWDD + yyyyMMdd + 四位自增序号</p>
     *
     * @return 订单编号
     */
    private String generateOrderNo() {
        String prefix = ORDERKEY + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        String maxNo = tmsOrderMapper.selectMaxOrderNoByPrefix(prefix);
        int seq = 1;
        if (StringUtils.isNotEmpty(maxNo) && maxNo.length() >= prefix.length() + 4) {
            try {
                seq = Integer.parseInt(maxNo.substring(prefix.length())) + 1;
            } catch (NumberFormatException e) {
                throw new ServiceException("订单编号格式异常");
            }
        }
        return prefix + String.format("%04d", seq);
    }

    /**
     * 分页查询订单列表
     *
     * @param orderQuery 查询条件
     * @return 订单列表
     */
    @Override
    public List<TmsOrderVo> selectPageQuery(TmsOrderQuery orderQuery) {
        TmsOrderQuery safeQuery = orderQuery == null ? new TmsOrderQuery() : orderQuery;
        List<TmsOrderVo> list = tmsOrderMapper.selectOrderList(safeQuery);
        fillCargoAgg(list);
        return list;
    }

    /**
     * 根据货物明细汇总订单件数、重量与货物类型
     *
     * @param order 订单详情
     * @param cargoList 货物明细列表
     */
    private void fillTotalsFromCargoList(TmsOrderVo order, List<TmsOrderCargoVo> cargoList) {
        BigDecimal totalQuantity = BigDecimal.ZERO;
        BigDecimal totalWeight = BigDecimal.ZERO;
        String cargoType = null;
        String cargoName = null;
        String reqVehicleType = null;
        String reqVehicleLength = null;
        int cargoCount = 0;
        if (cargoList != null) {
            for (TmsOrderCargoVo cargo : cargoList) {
                if (cargo == null) {
                    continue;
                }
                cargoCount++;
                if (cargoName == null) {
                    cargoName = cargo.getCargoName();
                }
                if (cargoType == null) {
                    cargoType = cargo.getCargoType();
                }
                if (reqVehicleType == null) {
                    reqVehicleType = cargo.getReqVehicleType();
                }
                if (reqVehicleLength == null) {
                    reqVehicleLength = cargo.getReqVehicleLength();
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
        order.setCargoName(cargoName);
        order.setReqVehicleType(reqVehicleType);
        order.setReqVehicleLength(reqVehicleLength);
        order.setCargoCount(cargoCount);
    }

    /**
     * 为订单列表批量回填货物汇总信息
     *
     * @param list 订单列表
     */
    private void fillCargoAgg(List<TmsOrderVo> list) {
        PageHelper.clearPage();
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
            order.setCargoName(agg.getCargoName());
            order.setReqVehicleType(agg.getReqVehicleType());
            order.setReqVehicleLength(agg.getReqVehicleLength());
            order.setCargoCount(agg.getCargoCount());
        }
    }

    /**
     * 新增订单及货物明细
     * <p>订单编号规则：YWDD + yyyyMMdd + 四位自增序号</p>
     *
     * @param tmsOrderSaveReq 订单及货物
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void insertOrder(TmsOrderSaveReq orderSaveReq) {
        List<TmsOrderCargoSaveReq> cargoList = orderSaveReq.getCargoList();
        if (cargoList == null || cargoList.isEmpty()) {
            throw new ServiceException("请至少添加一条货物信息");
        }
        String orderNo = generateOrderNo();
        orderSaveReq.setOrderNo(orderNo);
        tmsOrderMapper.insertOrder(orderSaveReq);
        Long orderId = orderSaveReq.getOrderId();
        for (TmsOrderCargoSaveReq cargo : cargoList) {
            cargo.setOrderId(orderId);
        }
        tmsOrderCargoMapper.batchInsertCargo(cargoList);
    }

    /**
     * 修改订单及货物明细
     *
     * @param tmsOrderSaveReq 订单及货物（须含 orderId）
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateOrder(TmsOrderSaveReq orderSaveReq) {
        Long orderId = orderSaveReq.getOrderId();
        if (orderId == null) {
            throw new ServiceException("主键ID不能为空");
        }
        List<TmsOrderCargoSaveReq> cargoList = orderSaveReq.getCargoList();
        if (cargoList == null || cargoList.isEmpty()) {
            throw new ServiceException("请至少添加一条货物信息");
        }
        tmsOrderMapper.updateOrder(orderSaveReq);
        tmsOrderCargoMapper.batchUpdateCargo(cargoList);
    }

    /**
     * 按主键查询订单及货物明细
     *
     * @param orderId 订单主键ID
     * @return 订单详情
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public TmsOrderVo selectOrderById(Long orderId) {
        if (orderId == null) {
            throw new ServiceException("主键ID不能为空");
        }
        TmsOrderVo orderVos = tmsOrderMapper.selectOrderById(orderId);
        List<TmsOrderCargoVo> cargoList = tmsOrderCargoMapper.selectCargoListByOrderId(orderId);
        orderVos.setCargoList(cargoList);
        fillTotalsFromCargoList(orderVos, cargoList);
        return orderVos;
    }

    /**
     * 批量删除订单
     *
     * @param orderIds 订单主键id集合
     */
    @Override
    public void deleteBatchById(List<Long> orderIds) {
        if (orderIds == null || orderIds.isEmpty()) {
            throw new ServiceException("主键id集合不能为空");
        }
        tmsOrderMapper.deleteOrderByIds(orderIds);
        tmsOrderCargoMapper.deleteCargoByOrderIds(orderIds);
    }

    /**
     * 接单后创建或恢复托运合同
     *
     * @param tmsOrderVo 订单信息
     * @param tmsCsgnContractVO 已存在的合同（可空）
     */
    private void insertCsgnContract(TmsOrderVo tmsOrderVo, TmsCsgnContractVO tmsCsgnContractVO) {
        if (tmsCsgnContractVO == null) {
            contractService.insertCsgnContract(createTmsCsgnContractSaveDTO(tmsOrderVo));
            return;
        }
        csgnContractMapper.restoreCsgnContractById(tmsCsgnContractVO.getId());
    }

    /**
     * 取消接单时软删关联合同
     *
     * @param tmsCsgnContractVO 合同信息
     */
    private void deleteCsgnContract(TmsCsgnContractVO tmsCsgnContractVO) {
        if (tmsCsgnContractVO == null || tmsCsgnContractVO.getId() == null) {
            return;
        }
        csgnContractMapper.deleteCsgnContractById(tmsCsgnContractVO.getId());
    }

    /**
     * 接单 / 取消接单。
     * <p>接单时跳过已接单订单，仅对待接单更新状态并创建合同，返回处理结果供前端提示。</p>
     *
     * @param type     take=接单，cancel=取消接单
     * @param orderIds 订单id集合
     * @return 成功/已接单/跳过明细与汇总文案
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

    /**
     * 组装接单/取消接单结果提示文案
     *
     * @param isTake 是否为接单
     * @param result 处理结果
     * @return 提示文案
     */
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
    /**
     * 查询已被待发车、运输中运单占用的司机ID列表
     *
     * @return 司机ID列表
     */
    @Override
    public List<Long> selectOccupiedDriverIds() {
        return tabulationService.selectOccupiedDriverIds();
    }

    /**
     * 查询调度可选司机
     * <p>启用状态，且没有待发车或运输中的运单。</p>
     *
     * @param query 司机查询条件
     * @return 可选司机列表
     */
    @Override
    public List<TmsDriverVo> selectAvailableDrivers(TmsDriverQuery query) {
        TmsDriverQuery safeQuery = query == null ? new TmsDriverQuery() : query;
        safeQuery.setStatus("0");
        safeQuery.setExcludeOccupied(Boolean.TRUE);
        return driverMapper.selectDriverList(safeQuery);
    }

    /**
     * 调度本公司车辆
     *
     * @param dispatchVehiclesReq 调度相关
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
            waybill.setDriverId(first.driver.getDriverId());
            waybill.setVehicleId(first.vehicle.getVehicleId());
            waybill.setWaybillStatus(TabulationStatus.PENDING_DEPART.getCode());
            tabulationService.insertTabulation(waybill);
            if (waybill.getWaybillId() == null) {
                throw new ServiceException("运单生成失败");
            }
            for (DispatchAssignment assignment : group) {
                tmsOrderCargoMapper.updateCargoDispatch(assignment.cargo.getCargoId(), waybill.getWaybillId());
            }
            waybillNos.add(waybill.getWaybillNo());
        }

        TmsOrderSaveReq orderSaveReq = new TmsOrderSaveReq();
        orderSaveReq.setOrderId(orderId);
        orderSaveReq.setOrderStatus(OrderStatus.PENDING_DEPART.getCode());
        orderSaveReq.setWaybillNo(String.join(",", waybillNos));
        orderSaveReq.setSchedulingMethod("0");
        tmsOrderMapper.updateOrder(orderSaveReq);
    }

    /**
     * 发布社会抢单
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void publishGrab(TmsOrderPublishGrabReq req) {
        Long orderId = req.getOrderId();
        TmsOrderVo order = tmsOrderMapper.selectOrderById(orderId);
        if (order == null) {
            throw new ServiceException("订单不存在");
        }
        if (!OrderStatus.ACCEPTED.getCode().equals(order.getOrderStatus())) {
            throw new ServiceException("只有已接单的订单可以发布抢单");
        }
        Set<Long> orderCargoIds = tmsOrderCargoMapper.selectCargoListByOrderId(orderId).stream()
                .map(TmsOrderCargoVo::getCargoId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        for (TmsOrderCargoSaveReq cargo : req.getCargoList()) {
            if (cargo.getCargoId() == null || !orderCargoIds.contains(cargo.getCargoId())) {
                throw new ServiceException("货物不属于该订单");
            }
            String reqType = StringUtils.isNotEmpty(cargo.getReqVehicleType())
                    ? cargo.getReqVehicleType() : cargo.getVehicleType();
            String reqLength = StringUtils.isNotEmpty(cargo.getReqVehicleLength())
                    ? cargo.getReqVehicleLength() : cargo.getVehicleLength();
            TmsOrderCargoSaveReq update = new TmsOrderCargoSaveReq();
            update.setCargoId(cargo.getCargoId());
            update.setReqVehicleType(reqType);
            update.setReqVehicleLength(reqLength);
            tmsOrderCargoMapper.updateCargo(update);
        }

        TmsOrderSaveReq orderSaveReq = new TmsOrderSaveReq();
        orderSaveReq.setOrderId(orderId);
        orderSaveReq.setOrderStatus(OrderStatus.OPEN_FOR_GRAB.getCode());
        orderSaveReq.setSchedulingMethod("1");
        orderSaveReq.setLoadTime(req.getLoadTime());
        orderSaveReq.setGrabQuote(req.getQuoteAmount());
        orderSaveReq.setGrabSettleType(req.getSettleType());
        orderSaveReq.setDriverRemark(req.getDriverRemark());
        orderSaveReq.setGrabPublishTime(new Date());
        tmsOrderMapper.updateOrder(orderSaveReq);
    }

    /**
     * 货源大厅分页
     */
    @Override
    public List<TmsOrderVo> selectHallPageQuery(TmsOrderQuery query) {
        TmsOrderQuery q = query == null ? new TmsOrderQuery() : query;
        q.setOrderStatus(OrderStatus.OPEN_FOR_GRAB.getCode());
        List<TmsOrderVo> list = tmsOrderMapper.selectOrderList(q);
        fillCargoAgg(list);
        return list;
    }

    /**
     * 货源大厅详情（仅待抢单）
     */
    @Override
    public TmsOrderVo selectHallOrderById(Long orderId) {
        if (orderId == null) {
            throw new ServiceException("订单ID不能为空");
        }
        TmsOrderVo order = selectOrderById(orderId);
        if (order == null) {
            throw new ServiceException("货源不存在");
        }
        if (!OrderStatus.OPEN_FOR_GRAB.getCode().equals(order.getOrderStatus())) {
            throw new ServiceException("该货源已不可抢单");
        }
        // 抢单前脱敏联系电话
        order.setSenderPhone(maskPhone(order.getSenderPhone()));
        order.setReceiverPhone(maskPhone(order.getReceiverPhone()));
        return order;
    }

    /**
     * 司机端：本人运单关联订单（已调度/已抢单后也可查看）
     */
    @Override
    public TmsOrderVo selectDriverOrderById(Long orderId) {
        if (orderId == null) {
            throw new ServiceException("订单ID不能为空");
        }
        Long userId = SecurityUtils.getUserId();
        if (userId == null) {
            throw new ServiceException("未登录");
        }
        TmsDriverVo driver = driverMapper.selectDriverByUserId(userId);
        if (driver == null || driver.getDriverId() == null) {
            throw new ServiceException("未绑定司机档案");
        }
        TmsTabulationQuery query = new TmsTabulationQuery();
        query.setOrderId(orderId);
        query.setDriverId(driver.getDriverId());
        List<TmsTabulationVo> waybills = tabulationService.selectTabulationList(query);
        if (waybills == null || waybills.isEmpty()) {
            throw new ServiceException("无权查看该订单");
        }
        TmsOrderVo order = selectOrderById(orderId);
        if (order == null) {
            throw new ServiceException("订单不存在");
        }
        return order;
    }

    private static String maskPhone(String phone) {
        if (phone == null || phone.isEmpty()) {
            return phone;
        }
        String digits = phone.trim();
        if (digits.length() < 7) {
            return "****";
        }
        return digits.substring(0, 3) + "****" + digits.substring(digits.length() - 4);
    }

    /**
     * 司机抢单
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void grabOrder(TmsOrderGrabReq req) {
        Long userId = SecurityUtils.getUserId();
        TmsDriverVo driver = driverMapper.selectDriverByUserId(userId);
        if (driver == null) {
            throw new ServiceException("未找到司机档案，请先完善资料");
        }
        if (!"social".equals(driver.getDriverType())) {
            throw new ServiceException("仅社会司机可抢单");
        }
        if (!"approved".equals(driver.getCertStatus())) {
            throw new ServiceException("请先完成资质认证并通过审核后再抢单");
        }
        if (driver.getUserId() == null) {
            throw new ServiceException("司机未绑定登录账号");
        }

        Long orderId = req.getOrderId();
        TmsOrderVo order = tmsOrderMapper.selectOrderById(orderId);
        if (order == null) {
            throw new ServiceException("订单不存在");
        }
        if (!OrderStatus.OPEN_FOR_GRAB.getCode().equals(order.getOrderStatus())) {
            throw new ServiceException("手慢了，已被抢走");
        }

        List<TmsOrderCargoVo> cargoList = tmsOrderCargoMapper.selectCargoListByOrderId(orderId);
        if (cargoList == null || cargoList.isEmpty()) {
            throw new ServiceException("订单货物明细为空");
        }

        TmsVehicleVo vehicle = null;
        if (req.getVehicleId() != null) {
            vehicle = vehicleMapper.selectVehicleById(req.getVehicleId());
            if (vehicle == null) {
                throw new ServiceException("车辆不存在");
            }
            if (!Objects.equals(driver.getDriverId(), vehicle.getDriverId())) {
                throw new ServiceException("只能使用本人绑定车辆");
            }
            if (!"0".equals(vehicle.getStatus())) {
                throw new ServiceException("车辆未生效或不可用，请等待资质审核通过");
            }
        }

        TmsTabulationSaveReq waybill = new TmsTabulationSaveReq();
        waybill.setOrderId(order.getOrderId());
        waybill.setDriverId(driver.getDriverId());
        if (vehicle != null) {
            waybill.setVehicleId(vehicle.getVehicleId());
        }
        waybill.setWaybillStatus(TabulationStatus.PENDING_DEPART.getCode());
        tabulationService.insertTabulation(waybill);
        if (waybill.getWaybillId() == null || StringUtils.isEmpty(waybill.getWaybillNo())) {
            throw new ServiceException("运单生成失败");
        }

        for (TmsOrderCargoVo cargo : cargoList) {
            tmsOrderCargoMapper.updateCargoDispatch(cargo.getCargoId(), waybill.getWaybillId());
        }

        int claimed = tmsOrderMapper.claimOpenForGrab(orderId, waybill.getWaybillNo());
        if (claimed <= 0) {
            throw new ServiceException("手慢了，已被抢走");
        }
    }

    /**
     * 校验并解析单条货物的派车分配（车辆与司机）
     *
     * @param cargo 货物派车参数
     * @param orderCargoIds 订单下合法货物ID集合
     * @return 派车分配信息
     */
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
        if (driver.getUserId() != null && tabulationService.countOccupiedByUserId(driver.getUserId()) > 0) {
            throw new ServiceException(String.format("司机「%s」已有待发车或运输中的运单，请另选司机", driver.getDriverName()));
        }
        return new DispatchAssignment(cargo, vehicle, driver);
    }

    /**
     * 获取车辆展示用车牌号
     *
     * @param vehicle 车辆信息
     * @return 车牌号或车辆ID字符串
     */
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

    @Override
    public Map<String, String> countFormOrderStatus() {
        Map<String, OrderStatusCount> raw = tmsOrderMapper.countFormOrderStatus();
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

    /**
     * 司机发车后：订单待发车 → 运输中
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void syncStatusAfterWaybillDepart(Long orderId) {
        if (orderId == null) {
            return;
        }
        TmsOrderVo order = tmsOrderMapper.selectOrderById(orderId);
        if (order == null) {
            return;
        }
        if (!OrderStatus.PENDING_DEPART.getCode().equals(order.getOrderStatus())) {
            return;
        }
        updateOrderStatusOnly(orderId, OrderStatus.IN_TRANSIT.getCode());
    }

    /**
     * 司机送达后：运单货物 → delivered，并按货物到货情况刷新订单
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void syncStatusAfterWaybillArrive(Long waybillId, Long orderId) {
        if (waybillId != null) {
            tmsOrderCargoMapper.markDeliveredByWaybillId(waybillId);
        }
        refreshOrderStatusByCargoReceive(orderId);
    }

    /**
     * 客户确认收货；全部确认后订单 → 已完成
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public TmsOrderVo confirmReceive(TmsOrderConfirmReceiveReq req) {
        if (req == null || req.getOrderId() == null) {
            throw new ServiceException("订单ID不能为空");
        }
        Long orderId = req.getOrderId();
        TmsOrderVo order = tmsOrderMapper.selectOrderById(orderId);
        if (order == null) {
            throw new ServiceException("订单不存在");
        }
        String status = order.getOrderStatus();
        if (OrderStatus.COMPLETED.getCode().equals(status)) {
            throw new ServiceException("订单已完成，无需重复确认");
        }
        if (!OrderStatus.IN_TRANSIT.getCode().equals(status)
                && !OrderStatus.PENDING_CONFIRM.getCode().equals(status)
                && !OrderStatus.SIGNED.getCode().equals(status)) {
            throw new ServiceException("当前订单状态不可确认收货");
        }

        List<Long> cargoIds = req.getCargoIds();
        int rows;
        if (cargoIds == null || cargoIds.isEmpty()) {
            rows = tmsOrderCargoMapper.confirmReceiveAllDeliveredByOrderId(orderId);
        } else {
            // 指定货物：允许待客户确认/已签收运单下仍为 pending 的货物确认
            rows = tmsOrderCargoMapper.confirmReceiveByCargoIds(orderId, cargoIds);
        }
        if (rows <= 0) {
            throw new ServiceException("没有可确认的货物（需司机已送达）");
        }
        refreshWaybillStatusAfterCargoConfirm(orderId, cargoIds);
        refreshOrderStatusByCargoReceive(orderId);
        return selectOrderById(orderId);
    }

    /**
     * 客户确认后：本运单货物全部确认则运单 待客户确认 → 已签收
     */
    private void refreshWaybillStatusAfterCargoConfirm(Long orderId, List<Long> cargoIds) {
        List<TmsOrderCargoVo> cargos = tmsOrderCargoMapper.selectCargoListByOrderId(orderId);
        if (cargos == null || cargos.isEmpty()) {
            return;
        }
        Set<Long> targetWaybillIds = new LinkedHashSet<>();
        if (cargoIds != null && !cargoIds.isEmpty()) {
            Set<Long> idSet = new HashSet<>(cargoIds);
            for (TmsOrderCargoVo cargo : cargos) {
                if (cargo.getCargoId() != null && idSet.contains(cargo.getCargoId()) && cargo.getWaybillId() != null) {
                    targetWaybillIds.add(cargo.getWaybillId());
                }
            }
        } else {
            for (TmsOrderCargoVo cargo : cargos) {
                if (cargo.getWaybillId() != null
                        && CargoReceiveStatus.CONFIRMED.getCode().equals(cargo.getReceiveStatus())) {
                    targetWaybillIds.add(cargo.getWaybillId());
                }
            }
        }
        for (Long waybillId : targetWaybillIds) {
            tabulationService.markSignedIfAllCargoConfirmed(waybillId);
        }
    }

    /**
     * 按运单进度和货物确认结果刷新订单：
     * 全部货物 confirmed → completed；
     * 全部有效运单已送达（待客户确认/已签收）或货物均已送达 → pending_confirm；
     * 任一运单已发车或已送达 → in_transit；
     * 否则保持待发车。
     */
    private void refreshOrderStatusByCargoReceive(Long orderId) {
        if (orderId == null) {
            return;
        }
        TmsOrderVo order = tmsOrderMapper.selectOrderById(orderId);
        if (order == null) {
            return;
        }
        String current = order.getOrderStatus();
        if (!OrderStatus.PENDING_DEPART.getCode().equals(current)
                && !OrderStatus.IN_TRANSIT.getCode().equals(current)
                && !OrderStatus.PENDING_CONFIRM.getCode().equals(current)
                && !OrderStatus.SIGNED.getCode().equals(current)) {
            return;
        }

        List<TmsOrderCargoVo> cargos = tmsOrderCargoMapper.selectCargoListByOrderId(orderId);
        boolean allConfirmed = cargos != null && !cargos.isEmpty();
        boolean allCargoDelivered = cargos != null && !cargos.isEmpty();
        if (cargos != null) {
            for (TmsOrderCargoVo cargo : cargos) {
                String rs = cargo.getReceiveStatus();
                if (rs == null || rs.isEmpty()) {
                    rs = CargoReceiveStatus.PENDING.getCode();
                }
                if (!CargoReceiveStatus.CONFIRMED.getCode().equals(rs)) {
                    allConfirmed = false;
                }
                if (CargoReceiveStatus.PENDING.getCode().equals(rs)) {
                    allCargoDelivered = false;
                }
            }
        }

        TmsTabulationQuery waybillQuery = new TmsTabulationQuery();
        waybillQuery.setOrderId(orderId);
        List<TmsTabulationVo> waybills = tabulationService.selectTabulationList(waybillQuery);
        boolean hasActiveWaybill = false;
        boolean allWaybillArrived = true;
        boolean anyWaybillStarted = false;
        if (waybills != null) {
            for (TmsTabulationVo waybill : waybills) {
                if (waybill == null) {
                    continue;
                }
                String ws = waybill.getWaybillStatus();
                if (TabulationStatus.CANCELED.getCode().equals(ws)) {
                    continue;
                }
                hasActiveWaybill = true;
                boolean arrived = TabulationStatus.PENDING_CONFIRM.getCode().equals(ws)
                        || TabulationStatus.SIGNED.getCode().equals(ws);
                boolean started = arrived || TabulationStatus.IN_TRANSIT.getCode().equals(ws);
                if (!arrived) {
                    allWaybillArrived = false;
                }
                if (started) {
                    anyWaybillStarted = true;
                }
            }
        }
        if (!hasActiveWaybill) {
            allWaybillArrived = false;
        }

        String next;
        if (allConfirmed) {
            next = OrderStatus.COMPLETED.getCode();
        } else if (allWaybillArrived || allCargoDelivered) {
            next = OrderStatus.PENDING_CONFIRM.getCode();
        } else if (anyWaybillStarted) {
            next = OrderStatus.IN_TRANSIT.getCode();
        } else {
            next = OrderStatus.PENDING_DEPART.getCode();
        }

        if (!next.equals(current)) {
            updateOrderStatusOnly(orderId, next);
        }
    }

    private void updateOrderStatusOnly(Long orderId, String orderStatus) {
        TmsOrderSaveReq saveReq = new TmsOrderSaveReq();
        saveReq.setOrderId(orderId);
        saveReq.setOrderStatus(orderStatus);
        saveReq.setUpdateBy(SecurityUtils.getUsername());
        tmsOrderMapper.updateOrder(saveReq);
    }
}
