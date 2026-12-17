package com.tms.system.tabulation.domain.dto;

import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.tms.common.core.domain.BaseEntity;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 运单新增/修改。业务关联：orderId、driverId、vehicleId。
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TmsTabulationSaveReq extends BaseEntity {
    private static final long serialVersionUID = 1L;

    /** 运单ID（修改时必填） */
    private Long waybillId;

    /** 运单号（服务端生成） */
    private String waybillNo;

    @NotNull(message = "订单ID不能为空")
    /** 订单ID */
    private Long orderId;

    /** 执行司机档案ID */
    private Long driverId;

    /** 执行车辆ID */
    private Long vehicleId;

    /** 运单状态 */
    private String waybillStatus;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    /** 实际发货时间 */
    private Date actualShipTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    /** 实际收货时间 */
    private Date actualReceiveTime;
}
