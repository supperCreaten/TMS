package com.tms.system.system.service;

import com.tms.system.system.domain.dto.SysDictDataSaveReq;
import com.tms.system.system.domain.vo.SysDictDataVo;

import java.util.List;

/**
 * 字典数据 业务层
 */
public interface SysDictDataService {
    /**
     * 批量新增字典数据
     *
     * @param dictData 字典数据列表
     */
    void insertDictData(List<SysDictDataSaveReq> dictData);

    /**
     * 批量修改字典数据
     *
     * @param dictData 字典数据列表
     */
    void updateDictData(List<SysDictDataSaveReq> dictData);

    /**
     * 根据字典类型主键查询字典数据列表
     *
     * @param id 字典类型主键ID
     * @return 字典数据列表
     */
    List<SysDictDataVo> selectDictDataByDictId(Long id);

}