package com.tms.system.contract.mapper;

import com.tms.system.contract.domain.dto.TmsCsgnContractQueryDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.vo.ContractStatusCount;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;
import org.apache.ibatis.annotations.MapKey;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

/**
 * 托运合同 数据层
 */
public interface TmsCsgnContractMapper {
    /**
     * 查询托运合同列表
     */
    List<TmsCsgnContractVO> selectCsgnContractList(TmsCsgnContractQueryDTO query);

    /**
     * 按主键查询托运合同
     */
    TmsCsgnContractVO selectCsgnContractById(Long id);


    /**
     * 按订单id查询托运合同
     */
    TmsCsgnContractVO selectCsgnContractByOrderId(Long orderId);

    /**
     * 按订单ID集合批量查询托运合同（含已逻辑删除，每单取最新一条）
     */
    List<TmsCsgnContractVO> selectCsgnContractByOrderIds(@Param("orderIds") List<Long> orderIds);

    /**
     * 按合同编号查询（唯一性校验）
     */
    TmsCsgnContractVO checkContractNoUnique(@Param("contractNo") String contractNo);

    /**
     * 按前缀查询最大合同编号
     */
    String selectMaxContractNoByPrefix(@Param("prefix") String prefix);

    /**
     * 新增托运合同
     */
    int insertCsgnContract(TmsCsgnContractSaveDTO contract);

    /**
     * 修改托运合同
     */
    int updateCsgnContract(TmsCsgnContractSaveDTO contract);

    /**
     * 根据合同id逻辑恢复托运合同
     */
    int restoreCsgnContractById(Long id);

    /**
     * 根据合同id逻辑删除托运合同
     */
    int deleteCsgnContractById(Long id);


    /**
     * 批量逻辑删除托运合同
     */
    int deleteCsgnContractByIds(@Param("ids") Long[] ids);

    /**
     * 更新合同 PDF 元数据、存证号与签署状态。
     *
     * @param id             合同主键
     * @param pdfUrl         PDF 访问路径（可空表示不改时仍需传当前值）
     * @param pdfFileId      文件表主键
     * @param evidenceNo     存证号
     * @param contractStatus 合同状态：0待双方 / 1待甲方 / 2待乙方 / 3已签
     * @param updateBy       更新人
     * @return 影响行数
     */
    int updateContractPdfMeta(@Param("id") Long id,
            @Param("pdfUrl") String pdfUrl,
            @Param("pdfFileId") Long pdfFileId,
            @Param("evidenceNo") String evidenceNo,
            @Param("contractStatus") String contractStatus,
            @Param("updateBy") String updateBy);

    /**
     * 统计合同各个状态数量（含 ROLLUP 汇总行，状态为 all）
     *
     * @return key 为 contractStatus，value 为数量对象
     */
    @MapKey("contractStatus")
    Map<String, ContractStatusCount> countFormContractStatus();
}
