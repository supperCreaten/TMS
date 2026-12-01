package com.tms.system.resource.domain.dto;

import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

/**
 * 车辆列表查询参数
 */
@Data
public class TmsVehicleQuery {
    /** 车辆类型 */
    private String vehicleType;
    /** 所属承运商ID */
    private Long carrierId;
    /** 所属公司ID */
    private Long companyId;
    /** 绑定司机ID */
    private Long driverId;
    /** 状态 */
    private String status;

    /** 创建开始日期 */
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date beginCreateTime;

    /** 创建结束日期 */
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date endCreateTime;
}
