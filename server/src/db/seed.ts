import type { Db } from './pool';

export async function seedDb(db: Db): Promise<void> {
  // pg 的 COUNT(*) 返回 string, 必须 Number() 转换
  const catCount = await db.get<{ count: number }>('SELECT COUNT(*) as count FROM categories');
  if (Number(catCount?.count ?? 0) > 0) {
    console.log('[DB] 种子数据已存在，跳过填充');
    return;
  }

  await db.transaction(async (tx) => {
    const insertCategory = async (name: string, sortOrder: number) => {
      await tx.run('INSERT INTO categories (name, sort_order) VALUES ($1, $2)', [name, sortOrder]);
    };
    const insertProduct = async (
      categoryId: number, name: string, price: number, imageUrl: string | null, specs: string | null, sortOrder: number
    ) => {
      await tx.run(
        'INSERT INTO products (category_id, name, price, image_url, specs, is_available, sort_order) VALUES ($1, $2, $3, $4, $5, 1, $6)',
        [categoryId, name, price, imageUrl, specs, sortOrder]
      );
    };

    await insertCategory('招牌汉堡', 1);
    await insertCategory('人气小食', 2);
    await insertCategory('冰爽饮品', 3);
    await insertCategory('超值套餐', 4);

    const burgerSpecs = JSON.stringify([{ name: '份量', options: ['单层', '双层'] }]);
    const drinkSpecs = JSON.stringify([{ name: '杯型', options: ['中杯', '大杯'] }]);
    const friesSpecs = JSON.stringify([{ name: '份量', options: ['小份', '中份', '大份'] }]);

    // 汉堡
    await insertProduct(1, '经典牛肉堡', 25.00, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop', burgerSpecs, 1);
    await insertProduct(1, '香辣鸡腿堡', 22.00, 'https://images.unsplash.com/photo-1572802419224-296b0aeee0d9?w=400&h=300&fit=crop', burgerSpecs, 2);
    await insertProduct(1, '芝士培根堡', 28.00, 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400&h=300&fit=crop', burgerSpecs, 3);
    await insertProduct(1, '双层巨无霸', 35.00, 'https://images.unsplash.com/photo-1586816001966-79b736744398?w=400&h=300&fit=crop', burgerSpecs, 4);
    await insertProduct(1, '奥尔良烤鸡堡', 24.00, 'https://images.unsplash.com/photo-1586190848862-99aa4a171e90?w=400&h=300&fit=crop', null, 5);
    await insertProduct(1, '鲜虾堡', 26.00, 'https://images.unsplash.com/photo-1555658636-6e4a36218be2?w=400&h=300&fit=crop', null, 6);

    // 小食
    await insertProduct(2, '黄金薯条', 12.00, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&h=300&fit=crop', friesSpecs, 1);
    await insertProduct(2, '麦乐鸡块(6块)', 15.00, 'https://images.unsplash.com/photo-1562967914-608f82629710?w=400&h=300&fit=crop', null, 2);
    await insertProduct(2, '香辣鸡翅(4只)', 18.00, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=400&h=300&fit=crop', null, 3);
    await insertProduct(2, '洋葱圈', 10.00, 'https://images.unsplash.com/photo-1639024471283-03518883512d?w=400&h=300&fit=crop', null, 4);
    await insertProduct(2, '玉米浓汤', 9.00, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=400&h=300&fit=crop', null, 5);

    // 饮品
    await insertProduct(3, '可口可乐', 8.00, 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&h=300&fit=crop', drinkSpecs, 1);
    await insertProduct(3, '冰爽柠檬茶', 10.00, 'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=400&h=300&fit=crop', drinkSpecs, 2);
    await insertProduct(3, '香草奶昔', 15.00, 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400&h=300&fit=crop', drinkSpecs, 3);
    await insertProduct(3, '美式咖啡', 14.00, 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=400&h=300&fit=crop', drinkSpecs, 4);
    await insertProduct(3, '橙汁', 12.00, 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=400&h=300&fit=crop', null, 5);

    // 套餐
    await insertProduct(4, '经典单人餐', 39.00, 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=400&h=300&fit=crop', null, 1);
    await insertProduct(4, '双人分享餐', 69.00, 'https://images.unsplash.com/photo-1610440042657-612c34d95e9f?w=400&h=300&fit=crop', null, 2);
    await insertProduct(4, '全家欢乐桶', 119.00, 'https://images.unsplash.com/photo-1513185158878-8d8c2a2a3da3?w=400&h=300&fit=crop', null, 3);
  });
  console.log('[DB] 种子数据填充完成');

  // 初始化打包费设置（如不存在）
  const settingCount = await db.get<{ count: number }>(
    "SELECT COUNT(*) as count FROM settings WHERE key = 'packaging_fee'"
  );
  if (Number(settingCount?.count ?? 0) === 0) {
    await db.run("INSERT INTO settings (key, value) VALUES ('packaging_fee', '2.00')");
    console.log('[DB] 默认打包费设置已初始化: ¥2.00');
  }
}
