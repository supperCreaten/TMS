package com.tms.common.core.controller;

import java.beans.PropertyEditorSupport;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.WebDataBinder;
import org.springframework.web.bind.annotation.InitBinder;
import com.github.pagehelper.PageHelper;
import com.github.pagehelper.PageInfo;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.core.domain.model.LoginUser;
import com.tms.common.core.page.PageDomain;
import com.tms.common.core.page.TableSupport;
import com.tms.common.utils.DateUtils;
import com.tms.common.utils.PageUtils;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.sql.SqlUtil;

/**
 * web层通用数据处理
 *
 * @author tms
 */
public class BaseController {
    protected final Logger logger = LoggerFactory.getLogger(this.getClass());

    /**
     * 将前台传递过来的日期格式的字符串，自动转化为Date类型
     */
    @InitBinder
    public void initBinder(WebDataBinder binder) {
        // Date 类型转换
        binder.registerCustomEditor(Date.class, new PropertyEditorSupport() {
            @Override
            public void setAsText(String text) {
                setValue(DateUtils.parseDate(text));
            }
        });
    }

    /**
     * 设置请求分页数据
     */
    protected void startPage() {
        PageUtils.startPage();
    }

    /**
     * 设置请求排序数据
     */
    protected void startOrderBy() {
        PageDomain pageDomain = TableSupport.buildPageRequest();
        if (StringUtils.isNotEmpty(pageDomain.getOrderBy())) {
            String orderBy = SqlUtil.escapeOrderBySql(pageDomain.getOrderBy());
            PageHelper.orderBy(orderBy);
        }
    }

    /**
     * 清理分页的线程变量
     */
    protected void clearPage() {
        PageUtils.clearPage();
    }

    /**
     * 响应请求分页数据
     * <pre>
     * data: {
     *   total, pageNum, pageSize, startRow, endRow, rows
     * }
     * </pre>
     */
    @SuppressWarnings({"rawtypes", "unchecked"})
    protected AjaxResult getDataTable(List<?> list) {
        return getDataTable(list, new PageInfo(list), null);
    }

    /**
     * 响应请求分页数据，并附带自定义字段（与分页字段平铺在 data 下）
     * <pre>
     * data: {
     *   total, pageNum, pageSize, startRow, endRow, rows, ...extra
     * }
     * </pre>
     */
    @SuppressWarnings({"rawtypes", "unchecked"})
    protected AjaxResult getDataTable(List<?> list, Map<String, Object> extra) {
        return getDataTable(list, new PageInfo(list), extra);
    }

    /**
     * 响应请求分页数据（列表行与 PageInfo 分离，便于 VO 转换后仍保留分页元信息）
     */
    protected AjaxResult getDataTable(List<?> rows, PageInfo<?> pageInfo) {
        return getDataTable(rows, pageInfo, null);
    }

    /**
     * 响应请求分页数据（列表行与 PageInfo 分离），并附带自定义字段
     *
     * @param rows     列表数据（可为 VO）
     * @param pageInfo 分页元信息
     * @param extra    自定义字段，会平铺合并进 data；勿覆盖 total/pageNum/pageSize/startRow/endRow/rows
     */
    protected AjaxResult getDataTable(List<?> rows, PageInfo<?> pageInfo, Map<String, Object> extra) {
        try {
            Map<String, Object> page = new LinkedHashMap<>(8);
            // total 用 Integer：全局 Jackson 会把 Long 序列化成字符串
            page.put("total", Integer.valueOf((int) pageInfo.getTotal()));
            page.put("pageNum", Integer.valueOf(pageInfo.getPageNum()));
            page.put("pageSize", Integer.valueOf(pageInfo.getPageSize()));
            page.put("startRow", Integer.valueOf((int) pageInfo.getStartRow()));
            page.put("endRow", Integer.valueOf((int) pageInfo.getEndRow()));
            page.put("rows", rows);
            if (extra != null && !extra.isEmpty()) {
                page.putAll(extra);
            }
            return AjaxResult.success(page);
        } finally {
            // 防止线程池复用时 PageHelper ThreadLocal 泄漏到后续请求
            clearPage();
        }
    }

    /**
     * 返回成功
     */
    public AjaxResult success() {
        return AjaxResult.success();
    }

    /**
     * 返回失败消息
     */
    public AjaxResult error() {
        return AjaxResult.error();
    }

    /**
     * 返回成功消息
     */
    public AjaxResult success(String message) {
        return AjaxResult.success(message);
    }

    /**
     * 返回成功消息
     */
    public AjaxResult success(Object data) {
        return AjaxResult.success(data);
    }

    /**
     * 返回失败消息
     */
    public AjaxResult error(String message) {
        return AjaxResult.error(message);
    }

    /**
     * 返回警告消息
     */
    public AjaxResult warn(String message) {
        return AjaxResult.warn(message);
    }

    /**
     * 响应返回结果
     *
     * @param rows 影响行数
     * @return 操作结果
     */
    protected AjaxResult toAjax(int rows) {
        return rows > 0 ? AjaxResult.success() : AjaxResult.error();
    }

    /**
     * 响应返回结果
     *
     * @param result 结果
     * @return 操作结果
     */
    protected AjaxResult toAjax(boolean result) {
        return result ? success() : error();
    }

    /**
     * 页面跳转
     */
    public String redirect(String url) {
        return StringUtils.format("redirect:{}", url);
    }

    /**
     * 获取用户缓存信息
     */
    public LoginUser getLoginUser() {
        return SecurityUtils.getLoginUser();
    }

    /**
     * 获取登录用户id
     */
    public Long getUserId() {
        return getLoginUser().getUserId();
    }

    /**
     * 获取登录用户名
     */
    public String getUsername() {
        return getLoginUser().getUsername();
    }
}
