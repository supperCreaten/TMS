package com.tms.system.order.domain.dto;

import com.tms.common.core.domain.BaseEntity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.util.List;


@Data
@EqualsAndHashCode(callSuper = true)
public class TmsOrderDispatchVehiclesReq extends BaseEntity {
    /**
     * 订单ID
     */
    private Long orderId;
    /**
     * 订单状态
     */
    private String orderStatus;
    /**
     * 货物信息列表
     */
    @Valid
    @NotEmpty(message = "货物信息不能为空")
    private List<TmsOrderCargoSaveReq> cargoList;
}