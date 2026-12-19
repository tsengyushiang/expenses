import { createRouter, createWebHashHistory } from 'vue-router'
import { track } from '@/services/analytics'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'add', component: () => import('@/views/AddExpenseView.vue') },
    { path: '/layout', name: 'layout', component: () => import('@/views/FormLayoutView.vue') },
    { path: '/split', name: 'split', component: () => import('@/views/SplitView.vue') },
    { path: '/search', name: 'search', component: () => import('@/views/SearchView.vue') },
    { path: '/records', name: 'records', component: () => import('@/views/ExpenseListView.vue') },
    {
      path: '/records/:id',
      name: 'record-detail',
      component: () => import('@/views/ExpenseDetailView.vue'),
      props: true,
    },
  ],
})

// One screen_view per page, named by route (add, records, record-detail, ...), so record ids never leave the app.
// Not page_view: Google already sends that itself on every URL change, and sending it too would count twice.
router.afterEach((to) => {
  const screen = String(to.name ?? 'unknown')
  track('screen_view', { firebase_screen: screen, firebase_screen_class: screen })
})

export default router
