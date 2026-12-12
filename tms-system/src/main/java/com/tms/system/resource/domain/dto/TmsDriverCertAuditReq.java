package com.tms.system.resource.domain.dto;

import lombok.Data;

/**
 * 司机资质审核（通过/驳回）
 */
@Data
public class TmsDriverCertAuditReq {
    /** 司机ID */
    private Long driverId;

    /** 驳回原因（驳回时必填） */
    private String rejectReason;
}
