const db = require('better-sqlite3')('data/kiosk.db');
const order = db.prepare("SELECT id FROM orders WHERE order_no='20260811001'").get();
if (order) {
  db.prepare('DELETE FROM order_items WHERE order_id=?').run(order.id);
  db.prepare('DELETE FROM orders WHERE id=?').run(order.id);
  console.log('test order deleted, id=' + order.id);
} else {
  console.log('order not found');
}
