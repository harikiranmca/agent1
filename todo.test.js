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

test("accent color is orange, not purple", () => {
  const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

  // The old purple palette must be gone entirely.
  const purples = ["#5b5fef", "#4a4ed8", "#ececff"];
  for (const purple of purples) {
    assert.ok(
      !html.toLowerCase().includes(purple),
      `purple color ${purple} should no longer appear in index.html`
    );
  }

  // The header should now use the orange accent.
  assert.match(
    html,
    /h1\s*\{[^}]*background:\s*#f5871f/i,
    "header background should be the orange accent #f5871f"
  );
});
