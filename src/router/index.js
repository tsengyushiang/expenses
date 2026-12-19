import { createRouter, createWebHashHistory } from 'vue-router'

export default createRouter({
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
