package com.tms.system.tabulation.domain.dto;

import java.util.Date;
import java.util.List;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

/**
 * 运单列表分页查询（筛选可走 LEFT JOIN 字段）
 */
@Data
public class TmsTabulationQuery {
    /** 运单号 */
    private String waybillNo;
    /** 订单ID */
    private Long orderId;
    /** 关联订单号（联查 tms_order） */
    private String orderNo;
    /** 执行司机档案ID */
    private Long driverId;
    /** 司机姓名（联查 tms_driver） */
    private String driverName;
    /** 车牌号（联查 tms_vehicle） */
    private String plateNo;
    /** 运单状态（单值） */
    private String waybillStatus;
    /** 运单状态列表（IN） */
    private List<String> waybillStatuses;
    /** 关键字（运单号 / 订单号 / 车牌） */
    private String keyword;

    @JsonFormat(pattern = "yyyy-MM-dd")
    /** 创建开始时间 */
    private Date beginCreateTime;

    @JsonFormat(pattern = "yyyy-MM-dd")
    /** 创建结束时间 */
    private Date endCreateTime;
}
