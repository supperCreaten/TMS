package com.tms.system.contract.service;

import java.util.List;
import java.util.Map;
import com.tms.system.contract.domain.dto.TmsCsgnContractQueryDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSignReq;
import com.tms.system.contract.domain.vo.TmsCsgnContractSignDetailVO;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;

/**
 * 托运合同服务
 */
public interface TmsCsgnContractService {
    /**
     * 按条件查询托运合同列表（含数据范围）。
     *
     * @param query 查询条件，可为 null
     * @return 合同列表
     */
    List<TmsCsgnContractVO> selectCsgnContractList(TmsCsgnContractQueryDTO query);

    /**
     * 按主键查询托运合同。
     *
     * @param id 合同主键
     * @return 合同详情
     */
    TmsCsgnContractVO selectCsgnContractById(Long id);

    /**
     * 新增托运合同（自动生成编号/名称，初始待双方签署）。
     *
     * @param contract 保存 DTO
     * @return 影响行数
     */
    int insertCsgnContract(TmsCsgnContractSaveDTO contract);

    /**
     * 修改托运合同。
     *
     * @param contract 保存 DTO（须含 id）
     * @return 影响行数
     */
    int updateCsgnContract(TmsCsgnContractSaveDTO contract);

    /**
     * 批量删除托运合同。
     *
     * @param ids 主键数组
     * @return 影响行数
     */
    int deleteCsgnContractByIds(Long[] ids);

    /**
     * 签署页聚合详情。
     * <p>副作用：补存证号；无 PDF 时首次生成并落库。</p>
     *
     * @param id 合同主键
     * @return 签署页 VO
     */
    TmsCsgnContractSignDetailVO selectSignDetail(Long id);

    /**
     * 预览合同 PDF 字节流。
     * <p>优先读已落库文件；缺失时再渲染落库。含已签署方签章与待签水印。</p>
     *
     * @param id 合同主键
     * @return PDF 二进制
     */
    byte[] previewPdf(Long id);

    /**
     * 甲/乙方电子签署。
     * <p>落签名（乙方可带章）后重渲 PDF，双方齐签则状态改为已签署。</p>
     *
     * @param req 签署请求
     * @return 最新签署详情
     */
    TmsCsgnContractSignDetailVO sign(TmsCsgnContractSignReq req);

    /**
     * 统计合同各状态数量（含 all 汇总）
     *
     * @return key 为合同状态（含 all），value 为数量字符串
     */
    Map<String, String> countFormContractStatus();
}
