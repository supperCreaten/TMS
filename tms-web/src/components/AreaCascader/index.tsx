import { useEffect, useState } from "react"
import type { AreaCascaderProps } from "@/interface"
import { Cascader, type CascaderProps } from "tdesign-react"

export type { AreaCascaderProps } from "@/interface"

type RegionOptions = NonNullable<CascaderProps["options"]>

let regionDataCache: RegionOptions | null = null
let regionDataPending: Promise<RegionOptions> | null = null

/**
 * 懒加载全国省市区数据，模块级缓存避免重复请求与并发重复 import。
 *
 * @returns 级联 options 的 Promise
 */
function loadRegionData() {
  if (regionDataCache) return Promise.resolve(regionDataCache)
  if (regionDataPending) return regionDataPending
  regionDataPending = import("element-china-area-data")
    .then((mod) => {
      regionDataCache = (mod.regionData ?? []) as RegionOptions
      return regionDataCache
    })
    .finally(() => {
      regionDataPending = null
    })
  return regionDataPending
}

/**
 * 省市区县级联选择；区划数据异步加载，避免首包同步打入全国数据。
 *
 * @param props 可覆盖 options，其余透传 Cascader
 * @returns TDesign Cascader
 */
export default function AreaCascader(props: AreaCascaderProps) {
  const {
    options: optionsProp,
    clearable = true,
    filterable = true,
    valueType = "full",
    showAllLevels = true,
    placeholder = "请选择省市区",
    ...rest
  } = props

  const [asyncOptions, setAsyncOptions] = useState<RegionOptions | undefined>(
    optionsProp ?? regionDataCache ?? undefined,
  )

  useEffect(() => {
    if (optionsProp) {
      setAsyncOptions(optionsProp)
      return
    }
    if (regionDataCache) {
      setAsyncOptions(regionDataCache)
      return
    }
    let cancelled = false
    void loadRegionData().then((data) => {
      if (!cancelled) setAsyncOptions(data)
    })
    return () => {
      cancelled = true
    }
  }, [optionsProp])

  return (
    <Cascader
      {...rest}
      options={asyncOptions}
      clearable={clearable}
      filterable={filterable}
      valueType={valueType}
      showAllLevels={showAllLevels}
      placeholder={asyncOptions ? placeholder : "区划加载中..."}
      disabled={rest.disabled || !asyncOptions}
    />
  )
}
