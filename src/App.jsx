import { useEffect, useState } from 'react'
import './App.css'

const STORAGE_KEY = 'todos'

function loadTodos() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []
  } catch {
    return []
  }
}

function App() {
  const [todos, setTodos] = useState(loadTodos)
  const [text, setText] = useState('')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  }, [todos])

  function addTodo(e) {
    e.preventDefault()
    const value = text.trim()
    if (!value) return
    setTodos([...todos, { id: crypto.randomUUID(), text: value }])
    setText('')
  }

  function deleteTodo(id) {
    setTodos(todos.filter((todo) => todo.id !== id))
  }

  return (
    <main className="app">
      <header>
        <h1>To-do</h1>
        <p className="count">
          {todos.length} {todos.length === 1 ? 'task' : 'tasks'}
        </p>
      </header>

      <form className="add-form" onSubmit={addTodo}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What needs doing?"
          aria-label="New task"
        />
        <button type="submit" disabled={!text.trim()}>
          Add
        </button>
      </form>

      {todos.length === 0 ? (
        <p className="empty">No tasks yet. Add one above.</p>
      ) : (
        <ul className="list">
          {todos.map((todo) => (
            <li key={todo.id}>
              <span>{todo.text}</span>
              <button
                type="button"
                className="delete"
                onClick={() => deleteTodo(todo.id)}
                aria-label={`Delete "${todo.text}"`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default App
