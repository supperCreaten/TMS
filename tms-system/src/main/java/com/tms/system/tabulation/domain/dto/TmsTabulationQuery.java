package com.tms.system.tabulation.domain.dto;

import java.util.Date;
import java.util.List;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

/**
 * 运单列表分页查询
 */
@Data
public class TmsTabulationQuery {
    /** 运单号 */
    private String waybillNo;
    /** 订单号 */
    private String orderNo;
    /** 订单ID */
    private Long orderId;
    /** 运单状态（单值，兼容旧调用） */
    private String waybillStatus;
    /** 运单状态列表（IN，司机端 Tab 用） */
    private List<String> waybillStatuses;
    /** 执行司机系统用户ID */
    private Long userId;
    /** 司机姓名 */
    private String driverName;
    /** 车牌号 */
    private String plateNo;
    /** 关键字（运单号/订单号/车牌号） */
    private String keyword;

    @JsonFormat(pattern = "yyyy-MM-dd")
    /** 创建开始时间 */
    private Date beginCreateTime;

    @JsonFormat(pattern = "yyyy-MM-dd")
    /** 创建结束时间 */
    private Date endCreateTime;
}
