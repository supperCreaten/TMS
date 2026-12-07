package com.tms.system.system.service.impl;

import com.tms.system.system.domain.dto.SysDictDataSaveReq;
import com.tms.system.system.domain.dto.SysDictQuery;
import com.tms.system.system.domain.dto.SysDictSaveReq;
import com.tms.system.system.domain.vo.SysDictDataVo;
import com.tms.system.system.domain.vo.SysDictVo;
import com.tms.system.system.mapper.SysDictDataMapper;
import com.tms.system.system.mapper.SysDictMapper;
import com.tms.system.system.service.SysDictService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * 字典类型 业务层处理
 */
@Service
public class SysDictServiceImpl implements SysDictService {
    /** 单次删除条数上限，避免一次提交过多主键 */
    private static final int DELETE_LIMIT = 200;

    @Autowired
    private SysDictMapper dictMapper;

    @Autowired
    private SysDictDataMapper dictDataMapper;

    private void assertDictCodeUnique(SysDictSaveReq dict) {
        String dictCode = dict.getDictCode();
        Long dictId = dict.getDictId();
        SysDictVo row = dictMapper.selectDictByCode(dictCode);
        if (row == null || !dictCode.equals(row.getDictCode())) {
            return;
        }
        if (dictId == null || !dictId.equals(row.getDictId())) {
            throw new IllegalArgumentException("字典编码已存在");
        }
    }

    /**
     * 去掉空行，校验标签和键值，并检查同一次提交里的键值重复。
     *
     * @param items 前端提交的字典项
     * @return 可入库的字典项；入参为 null 时返回 null
     */
    private List<SysDictDataSaveReq> normalizeItems(List<SysDictDataSaveReq> items) {
        if (items == null) {
            return null;
        }
        List<SysDictDataSaveReq> result = new ArrayList<>();
        Set<String> values = new HashSet<>();
        for (SysDictDataSaveReq item : items) {
            if (item == null) {
                continue;
            }
            String label = item.getDictLabel() == null ? "" : item.getDictLabel().trim();
            String value = item.getDictValue() == null ? "" : item.getDictValue().trim();
            if (label.isEmpty() && value.isEmpty() && item.getId() == null) {
                continue;
            }
            if (label.isEmpty() || value.isEmpty()) {
                throw new IllegalArgumentException("字典项名称和键值不能为空");
            }
            if (!values.add(value)) {
                throw new IllegalArgumentException("字典键值重复：" + value);
            }
            item.setDictLabel(label);
            item.setDictValue(value);
            if (item.getStatus() == null || item.getStatus().isEmpty()) {
                item.setStatus("0");
            }
            result.add(item);
        }
        return result;
    }

    /**
     * 查询系统字典列表
     *
     * @param query 查询条件
     * @return 字典列表
     */
    @Override
    public List<SysDictVo> selectDictList(SysDictQuery query) {
        return dictMapper.selectDictList(query == null ? new SysDictQuery() : query);
    }

    /**
     * 新增保存字典
     *
     * @param dict 字典信息
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void insertDict(SysDictSaveReq req) {
        assertDictCodeUnique(req);
        dictMapper.insertDict(req);
        Long dictId = req.getDictId();
        List<SysDictDataSaveReq> dictData = normalizeItems(req.getItems());
        if (dictData == null) {
            return;
        }
        dictData.forEach(v -> {
            v.setDictId(dictId);
            dictDataMapper.insertDictData(v);
        });
    }

    /**
     * 修改保存字典
     *
     * @param dict 字典信息
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void updateDict(SysDictSaveReq req) {
        if (req.getDictId() == null) {
            throw new IllegalArgumentException("主键id不能为空");
        }
        assertDictCodeUnique(req);
        dictMapper.updateDict(req);
        List<SysDictDataSaveReq> dictData = normalizeItems(req.getItems());
        if (dictData == null) {
            return;
        }
        // 有主键的更新，没有主键的新增；库里多出来的项软删除
        List<SysDictDataVo> existing = dictDataMapper.selectDictDataByDictId(req.getDictId());
        Set<Long> retainedIds = new HashSet<>();
        for (SysDictDataSaveReq item : dictData) {
            item.setDictId(req.getDictId());
            if (item.getId() == null) {
                dictDataMapper.insertDictData(item);
                continue;
            }
            retainedIds.add(item.getId());
            dictDataMapper.updateDictData(item);
        }
        if (existing == null) {
            return;
        }
        for (SysDictDataVo old : existing) {
            if (old.getId() != null && !retainedIds.contains(old.getId())) {
                dictDataMapper.deleteDictDataById(old.getId());
            }
        }
    }

    /**
     * 根据主键id查询字典
     *
     * @param id 主键ID
     * @return 字典详情
     */
    @Override
    public SysDictVo selectDictByDictId(Long id) {
        SysDictVo dict = dictMapper.selectDictById(id);
        List<SysDictDataVo> items = dictDataMapper.selectDictDataByDictId(id);
        dict.setItems(items);
        return dict;
    }

    /**
     * 根据字典编码查询字典项
     *
     * @param dictCode 字典编码
     * @return 字典项列表
     */
    @Override
    public List<SysDictDataVo> selectDictDataByCode(String dictCode) {
        SysDictVo row = dictMapper.selectDictByCode(dictCode);
        if (row == null) {
            throw new IllegalArgumentException("未找到");
        }
        return dictDataMapper.selectDictDataByDictId(row.getDictId());
    }

    /**
     * 根据主键id删除字典
     *
     * @param ids 主键ID集合
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public void deleteDictById(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return;
        }
        if (ids.size() > DELETE_LIMIT) {
            throw new IllegalArgumentException("一次最多删除 " + DELETE_LIMIT + " 条字典");
        }
        for (Long id : ids) {
            dictMapper.deleteDIctById(id);
            dictDataMapper.deleteDictDataByDictId(id);
        }
    }
}
