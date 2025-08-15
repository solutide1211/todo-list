<script setup>
import { ref, onMounted, computed } from 'vue'

const todos = ref([])
const newTodoText = ref('')
const newTodoPriority = ref('') // '' | 'low' | 'medium' | 'high'
onMounted(async () => {
  todos.value = await window.MyTodo.getTodos()
  console.log(todos.value)
})

const addTodo = async () => {
  if (newTodoText.value.trim() === '') {
    alert('请输入待办事项')
    return
  }
  const newTodo = {
    id: Date.now(),
    text: newTodoText.value.trim(),
    isComplete: false,
    priority: newTodoPriority.value // 新增：优先级
  }
  await window.MyTodo.addTodo(newTodo)
  todos.value.push(newTodo)
  newTodoText.value = ''
}

// 计算属性：按优先级排序，已完成的放最后
const sortedTodos = computed(() => {
  // 优先级权重（数字越小越靠前）
  const priorityWeight = {
    high: 0,
    medium: 1,
    low: 2,
    '': 3 // 默认
  }

  return [...todos.value].sort((a, b) => {
    // 先按 isComplete 排：未完成在前，已完成在后
    if (a.isComplete !== b.isComplete) {
      return a.isComplete ? 1 : -1
    }

    // 如果都是未完成 或 都是已完成，再按优先级排序
    return priorityWeight[a.priority] - priorityWeight[b.priority]
  })
})

// 切换单选框状态
const toggleTodo = async (id) => {
  // 调用主进程更新状态
  const updatedTodo = await window.MyTodo.toggleComplete(id)

  if (updatedTodo) {
    // 更新本地数据（确保 isComplete 字段一致）
    const localTodo = todos.value.find((t) => t.id === id)
    if (localTodo) {
      localTodo.isComplete = updatedTodo.isComplete
    }
  }
}
const priorityLabel = (value) => {
  switch (value) {
    case 'low':
      return '轻度'
    case 'medium':
      return '中度'
    case 'high':
      return '紧急'
    default:
      return ''
  }
}

const deleteTodo = async (id) => {
  await window.MyTodo.deleteTodo(id) // 调用主进程删除
  todos.value = todos.value.filter((t) => t.id !== id)
}
</script>

<template>
  <div class="app">
    <div class="glassContainer">
      <p>这是todo</p>
      <div class="add-todo-form">
        <input
          v-model="newTodoText"
          type="text"
          placeholder="输入新的待办事项..."
          class="todo-input"
          @keyup.enter="addTodo"
        />
        <!-- 优先级选择 -->
        <select v-model="newTodoPriority" class="priority-select">
          <option value="">默认</option>
          <option value="low">轻度</option>
          <option value="medium">中度</option>
          <option value="high">紧急</option>
        </select>
        <button class="add-btn" @click="addTodo">添加</button>
      </div>
      <ul>
        <li
          v-for="todo in sortedTodos"
          :key="todo.id"
          :class="['todo-item', { completed: todo.isComplete }, `priority-${todo.priority}`]"
        >
          <input
            type="checkbox"
            :checked="todo.isComplete"
            class="todo-checkbox"
            @change="toggleTodo(todo.id)"
          />
          <span class="todo-text">{{ todo.text }}</span>
          <!-- 优先级标签 -->
          <span v-if="todo.priority" class="priority-badge" :class="`priority-${todo.priority}`">
            {{ priorityLabel(todo.priority) }}
          </span>
          <button class="delete-btn" @click="deleteTodo(todo.id)">🗑️</button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.glassContainer {
  width: 100%;
  max-width: 520px;
  border-radius: 20px;
  background: rgba(51, 47, 47, 0.24);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.05);
  padding: 28px 24px;
  overflow: hidden;
  text-align: left;
}

.glassContainer p {
  color: #1a1a1a;
  font-size: 1.4rem;
  margin-bottom: 20px;
  text-align: center;
  font-weight: 600;
}

/* 表单布局 */
.add-todo-form {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
}

/* 输入框 */
.todo-input {
  flex: 1;
  padding: 12px 16px;
  border: 1px solid rgba(53, 51, 51, 0.4);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.2);
  color: #1a1a1a;
  font-size: 1rem;
  outline: none;
  transition: all 0.2s ease;
}

.todo-input:focus {
  border-color: rgba(255, 255, 255, 0.8);
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.5);
  background: rgba(255, 255, 255, 0.3);
}

.todo-input::placeholder {
  color: rgba(255, 255, 255, 0.6);
}

.priority-select {
  padding: 8px 12px;
  border: 1px solid rgba(255, 255, 255, 0.4);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.2);
  color: #1a1a1a;
  font-size: 0.95rem;
  backdrop-filter: blur(4px);
  transition: all 0.2s ease;
}

.priority-select:hover {
  border-color: rgba(255, 255, 255, 0.8);
}

/* 优先级标签 */
.priority-badge {
  font-size: 0.8rem;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 500;
  text-transform: nowrap;
}

/* 默认无样式 */

/* 轻度：绿色 */
.priority-low,
.priority-badge.priority-low {
  color: #2ecc71;
  border: 1px solid #2ecc71;
}

/* 中度：蓝色 */
.priority-medium,
.priority-badge.priority-medium {
  color: #3498db;
  border: 1px solid #3498db;
}

/* 紧急：橙色 */
.priority-high,
.priority-badge.priority-high {
  color: #e67e22;
  border: 1px solid #e67e22;
}

/* 可选：completed 状态下颜色变淡 */
li.completed .priority-badge {
  opacity: 0.6;
  filter: saturate(0.5);
}

/* 添加按钮 */
.add-btn {
  padding: 0 18px;
  border: none;
  border-radius: 12px;
  background: rgba(72, 70, 70, 0.4);
  color: #1a1a1a;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.add-btn:hover {
  background: rgba(255, 255, 255, 0.6);
  transform: translateY(-1px);
}

/* 列表项 */
li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 18px;
  margin: 8px 0;
  background: rgba(255, 255, 255, 0.16);
  border-radius: 12px;
  border-left: 3px solid rgba(255, 255, 255, 0.3);
  color: #1a1a1a;
  font-size: 1rem;
  transition: all 0.2s ease;
  /* ✅ 关键：让删除按钮靠右 */
  justify-content: space-between;
}

li:hover {
  background: rgba(255, 255, 255, 0.28);
}

/* 完成状态样式 */
li.completed {
  opacity: 0.8;
  background: rgba(200, 200, 220, 0.1);
  border-left-color: rgba(150, 150, 150, 0.3);
}

li.completed .todo-text {
  text-decoration: line-through;
  color: rgba(100, 100, 100, 0.7);
  font-style: italic;
}

.todo-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 14px 18px;
  margin: 8px 0;
  background: rgba(255, 255, 255, 0.16);
  border-radius: 12px;
  border-left: 3px solid rgba(255, 255, 255, 0.3);
  color: #1a1a1a;
  font-size: 1rem;
  transition: all 0.2s ease;
}

.delete-btn {
  opacity: 0;
  visibility: hidden;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 8px;
  background: rgba(255, 0, 0, 0.1);
  color: #e74c3c;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  justify-content: center;
  align-items: center;
}

/* ✅ 关键：当 li 悬停时，显示删除按钮 */
.todo-item:hover .delete-btn {
  opacity: 1;
  visibility: visible;
}

.delete-btn:hover {
  background: rgba(255, 0, 0, 0.2);
  transform: scale(1.1);
}

/* 单选框样式 */
.todo-checkbox {
  appearance: none;
  width: 18px;
  height: 18px;
  border: 2px solid rgba(90, 76, 76, 0.5);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.2);
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.todo-checkbox:checked {
  background: #007aff;
  border-color: #007aff;
}

.todo-checkbox:checked::after {
  content: '✓';
  display: block;
  color: white;
  font-size: 0.8rem;
  font-weight: bold;
  text-align: center;
  line-height: 1.05;
}
</style>
