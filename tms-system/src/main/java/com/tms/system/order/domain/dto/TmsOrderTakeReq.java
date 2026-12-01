package com.tms.system.order.domain.dto;

import com.tms.common.core.domain.BaseEntity;
import lombok.Data;
import lombok.EqualsAndHashCode;

import java.util.List;

@Data
@EqualsAndHashCode(callSuper = true)
public class TmsOrderTakeReq extends BaseEntity {
    /**
     * 订单ID集合
     */
    private List<Long> orderIds;
    /**
     * 订单状态
     */
    private String orderStatus;
    /**
     * 承运商id
     */
    private Long carrierId;
}
