package com.tms.system.tabulation.domain.dto;

import java.math.BigDecimal;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.tms.common.core.domain.BaseEntity;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.EqualsAndHashCode;

/**
 * 运单新增/修改（字段对齐 tms_tabulation）
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TmsTabulationSaveReq extends BaseEntity {
    private static final long serialVersionUID = 1L;

    /** 运单ID */
    private Long waybillId;
    /** 运单号 */
    private String waybillNo;

    @NotNull(message = "订单ID不能为空")
    /** 订单ID */
    private Long orderId;

    @NotBlank(message = "订单号不能为空")
    /** 订单号 */
    private String orderNo;

    /** 运单状态 */
    private String waybillStatus;
    /** 要求运输时长（小时） */
    private BigDecimal transportLimitHours;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    /** 实际发货时间 */
    private Date actualShipTime;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    /** 实际收货时间 */
    private Date actualReceiveTime;

    /** 执行司机系统用户ID（社会/公司司机统一用 user_id 绑定） */
    private Long userId;

    /** 司机姓名 */
    private String driverName;
    /** 司机电话 */
    private String driverPhone;

    /** 车辆id */
    private String vehicleId;

    /** 车牌号 */
    private String plateNo;
}
