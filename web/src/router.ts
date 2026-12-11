import { createRouter, createWebHistory } from 'vue-router'
import ChatView from './views/ChatView.vue'
import { MotionLabView } from './motion'

// 화면 주소
//   /                               마지막에 쓴 Agent 로 이동
//   /a/:agentId                     해당 Agent 새 대화
//   /a/:agentId/t/:threadId         해당 Agent 의 대화
//   /motion-lab                     모션 테마 미리보기 (개발·검증용)
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: ChatView },
    { path: '/a/:agentId', name: 'agent', component: ChatView, props: true },
    { path: '/a/:agentId/t/:threadId', name: 'thread', component: ChatView, props: true },
    { path: '/motion-lab', name: 'motion-lab', component: MotionLabView },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
