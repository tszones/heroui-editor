import { searchText } from './search-text.ts';

export type EmojiGroupId =
  | 'people'
  | 'nature'
  | 'food'
  | 'activity'
  | 'objects'
  | 'symbols';

export interface EmojiItem {
  /** The character itself. */
  id: string;
  /** Short name in the language of the editor, as typed after the colon. */
  name: string;
  /** More words that find it, also in English and Chinese. */
  keywords: string;
  group: EmojiGroupId;
}

/** `character name other words`, separated by spaces. */
const sets: Record<EmojiGroupId, string> = {
  people: `😀 grin happy 笑 开心
😂 laugh joy tears 大笑 笑哭
😊 smile blush 微笑
😉 wink 眨眼
😍 love heart eyes 喜欢 爱
😎 cool sunglasses 酷
🤔 thinking hmm 思考 想
😅 sweat phew 汗 尴尬
😢 sad cry 难过 哭
😡 angry mad 生气
😴 sleepy zzz 困 睡觉
😮 wow surprised 惊讶
🥳 party celebrate 派对 庆祝
🙃 upside silly 倒脸
🤯 mindblown shocked 震惊
🫠 melting hot 融化
👍 thumbsup yes ok 赞 好
👎 thumbsdown no 踩 不好
👏 clap applause 鼓掌
🙏 thanks please pray 谢谢 拜托
👋 wave hello bye 你好 再见
💪 strong muscle 加油 强
👀 eyes look 看
🤝 handshake deal 握手 合作`,
  nature: `🐱 cat 猫
🐶 dog 狗
🐼 panda 熊猫
🦊 fox 狐狸
🐝 bee 蜜蜂
🦋 butterfly 蝴蝶
🌻 sunflower flower 向日葵 花
🌸 blossom cherry 樱花
🌳 tree 树
🌱 seedling grow 发芽 成长
🍀 clover luck 幸运 四叶草
🌍 earth world 地球 世界
☀️ sun 太阳 晴
🌙 moon night 月亮 晚上
🌧️ rain 下雨
❄️ snow cold 雪 冷
🌈 rainbow 彩虹
🔥 fire hot lit 火`,
  food: `☕ coffee 咖啡
🍵 tea 茶
🍎 apple 苹果
🍓 strawberry 草莓
🥑 avocado 牛油果
🍞 bread 面包
🍕 pizza 披萨
🍜 noodles ramen 面条
🍚 rice 米饭
🍣 sushi 寿司
🎂 cake birthday 蛋糕 生日
🍪 cookie 饼干
🍺 beer 啤酒
🥂 cheers toast 干杯`,
  activity: `🎉 tada celebrate party 庆祝
🎈 balloon 气球
🎁 gift present 礼物
🏆 trophy win 奖杯 冠军
🥇 medal first 金牌 第一
⚽ soccer football 足球
🏀 basketball 篮球
🎯 target goal 目标
🎮 game 游戏
🎵 music 音乐
🎬 film movie 电影
🎨 art paint 画画 艺术
✈️ plane travel 飞机 旅行
🚗 car 汽车
🚲 bike 自行车
🏠 home house 家
🏖️ beach holiday 海滩 度假
🚀 rocket launch ship 火箭 发布`,
  objects: `💡 idea bulb 想法 灯泡
📌 pin 图钉 置顶
📝 memo note write 笔记 写
📖 book read 书 阅读
📚 books study 书 学习
📅 calendar date 日历 日期
⏰ alarm clock time 闹钟 时间
⏳ hourglass wait 等待 沙漏
💻 laptop computer 电脑
📱 phone mobile 手机
📷 camera photo 相机 照片
📎 clip attach 附件 回形针
🔍 search find 搜索 查找
🔒 lock private 锁 私密
🔑 key 钥匙
🔧 fix wrench 修理 工具
📦 package box 包裹 盒子
✉️ mail letter 邮件 信
📈 chart growth up 增长 图表
💰 money 钱`,
  symbols: `❤️ heart love red 爱心 红心
💙 blueheart 蓝心
💔 broken heartbreak 心碎
⭐ star favorite 星星
✨ sparkles new 闪亮 新
✅ check done yes 完成 对
❌ cross no wrong 错 不
⚠️ warning careful 警告 注意
❓ question 问题 疑问
❗ important exclamation 重要 感叹
💯 hundred perfect 满分
➡️ right arrow next 右 箭头
⬅️ left arrow back 左 箭头
⬆️ up arrow 上 箭头
⬇️ down arrow 下 箭头
🔴 redcircle stop 红色
🟢 greencircle go 绿色
🔔 bell remind 提醒 铃
🚫 forbidden stop 禁止
♻️ recycle 回收`,
};

function parse(group: EmojiGroupId): EmojiItem[] {
  return sets[group].split('\n').map((line) => {
    const [id, name, ...words] = line.split(' ');
    return { id, name, keywords: words.join(' '), group };
  });
}

export const emojiItems: readonly EmojiItem[] = (
  Object.keys(sets) as EmojiGroupId[]
).flatMap(parse);

/** The same emoji with the names of a language. The English ones find them too. */
export function emojiIn(names: Record<string, string>): readonly EmojiItem[] {
  return emojiItems.map((item) => {
    const [name, ...words] = names[item.id]?.split(' ') ?? [];
    if (!name) return item;
    const keywords = [...words, item.name, item.keywords].join(' ');
    return { ...item, name, keywords };
  });
}

const unspaced =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/** Chinese and Japanese have no spaces, so what somebody types may stand inside a word. */
const finds = (word: string, text: string) =>
  unspaced.test(text) ? word.includes(text) : word.startsWith(text);

/** Matches at the start of the name first, then anywhere. */
export function searchEmoji(
  items: readonly EmojiItem[],
  query: string
): readonly EmojiItem[] {
  const text = searchText(query.trim());
  if (!text) return items;
  const starts = items.filter(({ name }) => searchText(name).startsWith(text));
  const others = items.filter(
    (item) =>
      !starts.includes(item) &&
      searchText(`${item.name} ${item.keywords}`)
        .split(/\s/)
        .some((word) => finds(word, text))
  );
  return [...starts, ...others];
}
