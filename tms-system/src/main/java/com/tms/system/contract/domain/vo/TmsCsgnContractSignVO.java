package com.tms.system.contract.domain.vo;

import java.io.Serializable;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.Data;

/**
 * 托运合同签署记录
 */
@Data
public class TmsCsgnContractSignVO implements Serializable {

    private static final long serialVersionUID = 1L;

    private Long id;

    /** 托运合同ID */
    private Long contractId;

    /** 签署方（A甲方 B乙方） */
    private String party;

    /** 手写签名图 */
    private String signUrl;

    /** 电子章图 */
    private String sealUrl;

    /** 签署时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date signTime;

    /** 签署人 */
    private String signBy;
}
