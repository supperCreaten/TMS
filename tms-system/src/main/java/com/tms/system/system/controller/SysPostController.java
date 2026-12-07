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
import com.tms.system.system.domain.dto.SysPostQuery;
import com.tms.system.system.domain.dto.SysPostSaveReq;
import com.tms.system.system.domain.vo.SysPostVo;
import com.tms.system.system.service.ISysPostService;

/**
 * 岗位管理（对齐 /api/post）
 *
 * @author tms
 */
@RestController
@Tag(name = "岗位管理")
@RequestMapping("/post")
public class SysPostController extends BaseController {
    @Autowired
    private ISysPostService postService;

    /**
     * 根据条件分页查询岗位数据
     *
     * @param query 岗位查询条件
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasAnyPermi('system:post:list,system:user:add,system:user:edit')")
    @Operation(summary = "岗位分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) SysPostQuery query) {
        startPage();
        List<SysPostVo> list = postService.selectPostList(query);
        return getDataTable(list);
    }

    /**
     * 新增岗位
     *
     * @param req 岗位保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:post:add')")
    @Log(title = "岗位管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增岗位")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody SysPostSaveReq req) {
        if (!postService.checkPostNameUnique(req)) {
            return error("新增岗位'" + req.getPostName() + "'失败，岗位名称已存在");
        }
        if (!postService.checkPostCodeUnique(req)) {
            return error("新增岗位'" + req.getPostName() + "'失败，岗位编码已存在");
        }
        return toAjax(postService.insertPost(req));
    }

    /**
     * 修改岗位
     *
     * @param req 岗位保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:post:edit')")
    @Log(title = "岗位管理", businessType = BusinessType.UPDATE, bizId = "#req.postId")
    @Operation(summary = "修改岗位")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody SysPostSaveReq req) {
        if (!postService.checkPostNameUnique(req)) {
            return error("修改岗位'" + req.getPostName() + "'失败，岗位名称已存在");
        }
        if (!postService.checkPostCodeUnique(req)) {
            return error("修改岗位'" + req.getPostName() + "'失败，岗位编码已存在");
        }
        return toAjax(postService.updatePost(req));
    }

    /**
     * 根据岗位编号查询岗位详情
     *
     * @param postId 岗位编号
     * @return 岗位详情信息
     */
    @PreAuthorize("@ss.hasPermi('system:post:detail')")
    @Operation(summary = "岗位详情")
    @GetMapping("/detail")
    public AjaxResult detail(@RequestParam Long postId) {
        return success(postService.selectPostById(postId));
    }

    /**
     * 根据岗位编号删除岗位
     *
     * @param postId 岗位编号
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:post:delete')")
    @Log(title = "岗位管理", businessType = BusinessType.DELETE, bizId = "#postId")
    @Operation(summary = "删除岗位")
    @GetMapping("/delete")
    public AjaxResult delete(@RequestParam Long postId) {
        return toAjax(postService.deletePostById(postId));
    }
}