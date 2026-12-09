import { createRouter, createWebHistory } from 'vue-router'
import ChatView from './views/ChatView.vue'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'new', component: ChatView },
    { path: '/t/:threadId', name: 'thread', component: ChatView, props: true },
    // 모션 테마 미리보기 (개발·검증용, 화면 메뉴에는 개발 모드에서만 링크)
    { path: '/motion-lab', name: 'motion-lab', component: () => import('./views/MotionLabView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
