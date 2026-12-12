package com.tms.system.order.domain.dto;

import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.tms.common.core.domain.BaseEntity;
import com.tms.system.system.domain.CustomerCarrierScoped;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 订单列表查询参数
 * <p>下单日期按创建时间 create_time 筛选。</p>
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TmsOrderQuery extends BaseEntity implements CustomerCarrierScoped {
    private static final long serialVersionUID = 1L;

    /** 订单编号 */
    private String orderNo;

    /** 关联运单号 */
    private String waybillNo;

    /** 客户ID */
    private Long customerId;

    /** 客户名称 */
    private String customerName;

    /** 承运商ID */
    private Long carrierId;

    /**
     * 承运商列表：是否同时包含未接单订单（carrier_id 为空且待接单）。
     * 仅服务端注入。
     */
    private Boolean includeUnassignedPending;

    /** 承运商名称 */
    private String carrierName;

    /** 订单状态 */
    private String orderStatus;

    /** 运输类型（货源大厅筛选：ftl/ltl/cold_chain 等） */
    private String transportType;

    /** 始发地 */
    private String origin;

    /** 目的地 */
    private String destination;

    /** 货物类型（货源大厅筛选，匹配货物表 cargo_type） */
    private String cargoType;

    /** 需求车长（货源大厅筛选，匹配货物表；可为字典值或展示文案） */
    private String reqVehicleLength;

    /**
     * 报价排序（货源大厅）：asc 低到高 / desc 高到低；空则默认按发布时间
     */
    private String quoteSort;

    /** 下单日期起（按 create_time） */
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date beginOrderTime;

    /** 下单日期止（按 create_time） */
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date endOrderTime;
}
