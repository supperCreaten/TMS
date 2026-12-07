package com.tms.system.system.controller;

import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.system.system.domain.dto.SysDictQuery;
import com.tms.system.system.domain.dto.SysDictSaveReq;
import com.tms.system.system.domain.vo.SysDictDataVo;
import com.tms.system.system.domain.vo.SysDictVo;
import com.tms.system.system.service.SysDictService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.Collection;
import java.util.List;
import java.util.Map;

/**
 * 字典管理
 */
@RestController
@Tag(name = "字典管理")
@RequestMapping("/dict")
public class SysDictController extends BaseController {
    @Autowired
    private SysDictService dictService;

    /**
     * 根据条件分页查询字典列表
     *
     * @param query 字典查询条件
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasPermi('system:dict:list')")
    @Operation(summary = "字典列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) SysDictQuery query) {
        startPage();
        List<SysDictVo> items = dictService.selectDictList(query);
        return getDataTable(items);
    }

    /**
     * 按字典编码查询字典项列表
     *
     * @param query 字典查询条件（含 dictCode）
     * @return 字典项集合
     */
    @Operation(summary = "按编码查询字典项")
    @PostMapping("/allDict")
    public AjaxResult allDict(@RequestBody(required = false) SysDictQuery query) {
        String dictCode = query == null ? null : query.getDictCode();
        List<SysDictDataVo> dictData = dictService.selectDictDataByCode(dictCode);
        return success(dictData);
    }

    /**
     * 新增字典
     *
     * @param req 字典保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:dict:add')")
    @Log(title = "字典管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增字典")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody SysDictSaveReq req) {
        try {
            dictService.insertDict(req);
            return toAjax(true);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    /**
     * 更新字典
     *
     * @param req 字典保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:dict:edit')")
    @Log(title = "字典管理", businessType = BusinessType.UPDATE, bizId = "#req.dictId")
    @Operation(summary = "更新字典")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody SysDictSaveReq req) {
        try {
            dictService.updateDict(req);
            return toAjax(true);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    /**
     * 根据字典编号查询字典详情
     *
     * @param id 字典编号
     * @return 字典详情信息
     */
    @PreAuthorize("@ss.hasPermi('system:dict:detail')")
    @Operation(summary = "字典详情")
    @PostMapping("/queryById/{id}")
    public AjaxResult queryById(@Validated @PathVariable Long id) {
        SysDictVo dict = dictService.selectDictByDictId(id);
        return success(dict);
    }

    /**
     * 批量删除字典
     *
     * @param body 请求体，含 ids 字典编号集合
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:dict:delete')")
    @Log(title = "字典管理", businessType = BusinessType.DELETE, bizId = "#body['ids']")
    @Operation(summary = "删除字典")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Map<String, Object> body) {
        Object raw = body == null ? null : body.get("ids");
        if (!(raw instanceof Collection<?> collection) || collection.isEmpty()) {
            return error("参数不正确");
        }
        List<Long> ids = collection.stream().map(v -> Long.valueOf(String.valueOf(v))).toList();
        try {
            dictService.deleteDictById(ids);
            return toAjax(true);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}