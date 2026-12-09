package com.tms.system.contract.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import com.tms.system.contract.domain.dto.TmsCsgnContractSignSaveDTO;
import com.tms.system.contract.domain.vo.TmsCsgnContractSignVO;

/**
 * 托运合同签署记录 Mapper
 */
public interface TmsCsgnContractSignMapper {

    /**
     * 按合同一次查出双方签署记录（优先用于组装详情/PDF）。
     *
     * @param contractId 合同 ID
     * @return 签署记录列表（通常 0–2 条）
     */
    List<TmsCsgnContractSignVO> selectByContractId(@Param("contractId") Long contractId);

    /**
     * 按合同 + 方别查单条签署记录。
     *
     * @param contractId 合同 ID
     * @param party      A 或 B
     * @return 签署记录，不存在则 null
     */
    TmsCsgnContractSignVO selectByContractIdAndParty(@Param("contractId") Long contractId,
            @Param("party") String party);

    /**
     * 新增签署记录。
     *
     * @param sign 签署保存 DTO
     * @return 影响行数
     */
    int insertSign(TmsCsgnContractSignSaveDTO sign);

    /**
     * 更新签署记录（按主键）。
     *
     * @param sign 签署保存 DTO（须含 id）
     * @return 影响行数
     */
    int updateSign(TmsCsgnContractSignSaveDTO sign);
}
