package com.tms.system.system.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.system.system.domain.dto.SysDeptQuery;
import com.tms.system.system.domain.dto.SysDeptSaveReq;
import com.tms.system.system.domain.vo.SysDeptVo;
import com.tms.system.system.service.ISysDeptService;

/**
 * 部门管理（对齐 /api/dept）
 *
 * @author tms
 */
@RestController
@Tag(name = "部门管理")
@RequestMapping("/dept")
public class SysDeptController extends BaseController {
    @Autowired
    private ISysDeptService deptService;

    /**
     * 查询部门列表；lazy 为 true 时按 parentId 返回直属子级（未传 parentId 则返回根节点），否则返回完整树
     *
     * @param query 部门查询条件
     * @return 部门列表或部门树数据
     */
    @PreAuthorize("@ss.hasAnyPermi('system:dept:list,system:user:list,system:user:add,system:user:edit,system:post:add,system:post:edit')")
    @Operation(summary = "部门列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) SysDeptQuery query) {
        SysDeptQuery q = query == null ? new SysDeptQuery() : query;
        boolean lazy = Boolean.TRUE.equals(q.getLazy());
        if (lazy) {
            if (q.getParentId() == null) {
                q.setParentId(0L);
            }
            return success(deptService.selectDeptList(q));
        }
        List<SysDeptVo> depts = deptService.selectDeptList(q);
        return success(deptService.buildDeptTree(depts));
    }

    /**
     * 新增部门
     *
     * @param req 部门保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:dept:add')")
    @Log(title = "部门管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增部门")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody SysDeptSaveReq req) {
        if (!deptService.checkDeptNameUnique(req)) {
            return error("新增部门'" + req.getDeptName() + "'失败，部门名称已存在");
        }
        return toAjax(deptService.insertDept(req));
    }

    /**
     * 修改部门
     *
     * @param req 部门保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:dept:edit')")
    @Log(title = "部门管理", businessType = BusinessType.UPDATE, bizId = "#req.deptId")
    @Operation(summary = "修改部门")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody SysDeptSaveReq req) {
        Long deptId = req.getDeptId();
        if (!deptService.checkDeptNameUnique(req)) {
            return error("修改部门'" + req.getDeptName() + "'失败，部门名称已存在");
        }
        if (req.getParentId() != null && req.getParentId().equals(deptId)) {
            return error("修改部门'" + req.getDeptName() + "'失败，上级部门不能是自己");
        }
        return toAjax(deptService.updateDept(req));
    }

    /**
     * 根据部门编号查询部门详情
     *
     * @param deptId 部门编号
     * @return 部门详情信息
     */
    @PreAuthorize("@ss.hasPermi('system:dept:detail')")
    @Operation(summary = "部门详情")
    @GetMapping("/detail")
    public AjaxResult detail(@RequestParam Long deptId) {
        return success(deptService.selectDeptById(deptId));
    }

    /**
     * 根据部门编号删除部门
     *
     * @param deptId 部门编号
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:dept:delete')")
    @Log(title = "部门管理", businessType = BusinessType.DELETE, bizId = "#deptId")
    @Operation(summary = "删除部门")
    @GetMapping("/delete")
    public AjaxResult delete(@RequestParam Long deptId) {
        if (deptService.hasChildByDeptId(deptId)) {
            return warn("存在下级部门,不允许删除");
        }
        return toAjax(deptService.deleteDeptById(deptId));
    }
}