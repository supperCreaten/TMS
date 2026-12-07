package com.tms.system.system.controller;

import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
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
import com.tms.system.system.domain.dto.SysOperLogQuery;
import com.tms.system.system.service.ISysOperLogService;

/**
 * 操作日志
 */
@RestController
@Tag(name = "操作日志")
@RequestMapping("/operLog")
public class SysOperLogController extends BaseController
{
    @Autowired
    private ISysOperLogService operLogService;

    /**
     * 根据条件分页查询操作日志
     *
     * @param query 操作日志查询条件
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasPermi('system:operLog:list')")
    @Operation(summary = "操作日志分页")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) SysOperLogQuery query)
    {
        startPage();
        return getDataTable(operLogService.selectOperLogList(query));
    }

    /**
     * 根据日志编号查询操作日志详情
     *
     * @param operId 日志编号
     * @return 操作日志详情信息
     */
    @PreAuthorize("@ss.hasPermi('system:operLog:detail')")
    @Operation(summary = "操作日志详情")
    @GetMapping("/detail")
    public AjaxResult detail(@RequestParam Long operId)
    {
        return success(operLogService.selectOperLogById(operId));
    }

    /**
     * 批量删除操作日志
     *
     * @param body 请求体，含 operIds 编号集合
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:operLog:remove')")
    @Log(title = "操作日志", businessType = BusinessType.DELETE, bizId = "#body['operIds']")
    @Operation(summary = "删除操作日志")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Map<String, Object> body)
    {
        Object ids = body.get("operIds");
        if (ids instanceof java.util.Collection<?> collection)
        {
            Long[] operIds = collection.stream().map(v -> Long.valueOf(String.valueOf(v))).toArray(Long[]::new);
            return toAjax(operLogService.deleteOperLogByIds(operIds));
        }
        return error("参数不正确");
    }

    /**
     * 清空操作日志；若传入 days 则仅清理指定天数之前的记录
     *
     * @param body 请求体，可选 days 保留最近天数
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('system:operLog:remove')")
    @Log(title = "操作日志", businessType = BusinessType.CLEAN)
    @Operation(summary = "清空操作日志")
    @PostMapping("/clean")
    public AjaxResult clean(@RequestBody(required = false) Map<String, Object> body)
    {
        Integer days = null;
        if (body != null && body.get("days") != null)
        {
            days = Integer.valueOf(String.valueOf(body.get("days")));
        }
        if (days != null && days > 0)
        {
            operLogService.cleanOperLogByDays(days);
        }
        else
        {
            operLogService.cleanOperLog();
        }
        return success();
    }
}