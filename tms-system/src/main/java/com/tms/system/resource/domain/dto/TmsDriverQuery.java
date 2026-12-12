package com.tms.system.resource.domain.dto;

import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

/**
 * 司机列表查询参数
 */
@Data
public class TmsDriverQuery {
    /** 驾照类型 */
    private String licenseType;
    /** 所属承运商ID */
    private Long carrierId;
    /** 所属公司ID */
    private Long companyId;
    /** 状态 */
    private String status;

    /** 司机类型 social/company */
    private String driverType;

    /** 资质认证状态 none/pending/approved/rejected */
    private String certStatus;

    /**
     * 为 true 时排除已有待发车、运输中运单的司机。
     * 仅调度选本趟司机时传入。
     */
    private Boolean excludeOccupied;

    /** 创建开始日期 */
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date beginCreateTime;

    /** 创建结束日期 */
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date endCreateTime;
}
