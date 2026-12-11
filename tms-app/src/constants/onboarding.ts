export type OnboardingSlide = {
  key: 'source' | 'track' | 'earn';
  title: string;
  description: string;
};

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    key: 'source',
    title: '海量货源',
    description: '覆盖全国优质货源，匹配你的线路与车型，空驶更少、赚钱更快！',
  },
  {
    key: 'track',
    title: '全程可视',
    description: '运单状态实时同步，装卸进度一目了然，运输更安心！',
  },
  {
    key: 'earn',
    title: '轻松获单',
    description: '精准推送优质订单，帮司机轻松找到合适货源，赚钱更简单！',
  },
];
