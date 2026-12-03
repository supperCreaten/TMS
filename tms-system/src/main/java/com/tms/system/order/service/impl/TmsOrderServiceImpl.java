package com.tms.system.order.service.impl;

import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;
import com.tms.system.contract.mapper.TmsCsgnContractMapper;
import com.tms.system.contract.service.TmsCsgnContractService;
import com.tms.system.order.domain.dto.TmsOrderCargoSaveReq;
import com.tms.system.order.domain.dto.TmsOrderQuery;
import com.tms.system.order.domain.dto.TmsOrderSaveReq;
import com.tms.system.order.domain.dto.TmsOrderTakeReq;
import com.tms.system.order.domain.enums.OrderStatus;
import com.tms.system.order.domain.vo.TmsOrderCargoVo;
import com.tms.system.order.domain.vo.TmsOrderTakeResultVo;
import com.tms.system.order.domain.vo.TmsOrderVo;
import com.tms.system.order.mapper.TmsOrderCargoMapper;
import com.tms.system.order.mapper.TmsOrderMapper;
import com.tms.system.order.service.ITmsOrderService;
import com.tms.system.resource.domain.vo.TmsCarrierVo;
import com.tms.system.resource.mapper.TmsCarrierMapper;
import com.tms.system.system.service.OrgAccessService;
import org.jspecify.annotations.NonNull;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Objects;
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
        return tmsOrderMapper.selectOrderList(safeQuery);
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

            for (Long orderId : actionableIds) {
                TmsOrderVo order = orderMap.get(orderId);
                String orderNo = StringUtils.isNotEmpty(order.getOrderNo()) ? order.getOrderNo() : String.valueOf(orderId);
                TmsCsgnContractVO contract = csgnContractMapper.selectCsgnContractByOrderId(orderId);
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
}
