const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Load the inline <script> from index.html and run it in a Node context so we
// test the exact logic that ships in the browser.
function loadTodoModule() {
  const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, "index.html should contain a <script> block");

  const sandbox = { module: { exports: {} } };
  sandbox.module.exports = {};
  const ctx = vm.createContext({ module: sandbox.module, document: undefined });
  vm.runInContext(match[1], ctx);
  return ctx.module.exports;
}

const todo = loadTodoModule();

test("addTodo appends a trimmed todo with a unique id", () => {
  let list = todo.addTodo([], "  buy milk  ");
  assert.strictEqual(list.length, 1);
  assert.strictEqual(list[0].id, 1);
  assert.strictEqual(list[0].text, "buy milk");
  assert.strictEqual(list[0].done, false);

  list = todo.addTodo(list, "walk dog");
  assert.strictEqual(list.length, 2);
  assert.strictEqual(list[1].id, 2);
});

test("addTodo ignores empty or whitespace-only input", () => {
  assert.strictEqual(todo.addTodo([], "").length, 0);
  assert.strictEqual(todo.addTodo([], "   ").length, 0);
});

test("toggleTodo flips done for the matching id only", () => {
  const list = todo.addTodo(todo.addTodo([], "a"), "b");
  const toggled = todo.toggleTodo(list, 1);
  assert.strictEqual(toggled[0].done, true);
  assert.strictEqual(toggled[1].done, false);
});

test("deleteTodo removes the matching todo", () => {
  const list = todo.addTodo(todo.addTodo([], "a"), "b");
  const after = todo.deleteTodo(list, 1);
  assert.strictEqual(after.length, 1);
  assert.strictEqual(after[0].text, "b");
});

test("filterTodos returns the right subset", () => {
  let list = todo.addTodo(todo.addTodo([], "a"), "b");
  list = todo.toggleTodo(list, 1);
  assert.strictEqual(todo.filterTodos(list, "all").length, 2);
  assert.strictEqual(todo.filterTodos(list, "active").length, 1);
  assert.strictEqual(todo.filterTodos(list, "done").length, 1);
  assert.strictEqual(todo.filterTodos(list, "done")[0].text, "a");
});

test("remainingCount counts only undone todos", () => {
  let list = todo.addTodo(todo.addTodo([], "a"), "b");
  assert.strictEqual(todo.remainingCount(list), 2);
  list = todo.toggleTodo(list, 1);
  assert.strictEqual(todo.remainingCount(list), 1);
});

test("theme uses the green accent color, not the old indigo", () => {
  const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

  // The header should be painted with the green accent.
  assert.match(html, /h1\s*{[^}]*background:\s*#16a34a/i);

  // Every primary accent should be green and no indigo should remain.
  assert.ok(html.includes("#16a34a"), "green accent (#16a34a) should be present");
  assert.ok(!/#5b5fef/i.test(html), "old indigo accent (#5b5fef) should be gone");
  assert.ok(!/#4a4ed8/i.test(html), "old indigo hover (#4a4ed8) should be gone");
  assert.ok(!/#ececff/i.test(html), "old indigo tint (#ececff) should be gone");
});
