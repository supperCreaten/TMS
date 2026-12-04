package com.tms.system.contract.mapper;

import com.tms.system.contract.domain.dto.TmsCsgnContractQueryDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;
import org.apache.ibatis.annotations.Param;

import java.util.List;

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
}
