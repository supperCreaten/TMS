import { useEffect, useState } from "react"
import type { AreaCascaderProps } from "@/interface"
import { Cascader, type CascaderProps } from "tdesign-react"

export type { AreaCascaderProps } from "@/interface"

type RegionOptions = NonNullable<CascaderProps["options"]>

let regionDataCache: RegionOptions | null = null
let regionDataPending: Promise<RegionOptions> | null = null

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

/** 省 / 市 / 区县 级联；区划数据异步加载，避免首包同步打入全国数据 */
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
