import { tr } from '../app/i18n';

const CHAPTERS: Record<string, [string, string, string, string]> = {
  chapter_0_scene_0: ['你在废墟中醒来，与光泠相遇。', 'You awoke among ruins and met Elyra.', '离开废墟，了解这场旅程。', 'Leave the ruins and learn about the journey.'],
  chapter_0_scene_1_0: ['你与光泠来到斑牛镇附近，面前是巨石的考验。', 'You and Elyra reached the Monolith near Ban Niu Town.', '决定如何面对考验，寻找进入村庄的路。', 'Decide how to face the trial and find a way into the village.'],
  chapter_0_scene_2_0: ['你进入村庄，开始了解这里的人与他们的处境。', 'Inside the village, you are learning about its people.', '探索村庄，判断眼前的请求。', 'Explore the village and consider its requests.'],
  chapter_0_scene_2_1: ['你来到齿轮之城，遇见了这里不同的声音。', 'You arrived in the City of Gears and encountered differing voices.', '了解城中的冲突，决定是否介入。', 'Understand the city’s conflict and decide how to respond.'],
  chapter_0_scene_3_0: ['你与光泠走入山林，新的道路与危险逐渐显现。', 'You and Elyra entered the mountains, with new paths and dangers ahead.', '探索山林与洞窟，决定愿意承担的风险。', 'Explore the mountains and cave, and decide what risks to take.'],
  chapter_0_scene_4_0: ['旅程来到终章，先前的经历将影响你接下来的选择。', 'The journey has reached its final chapter; past experiences shape your choices.', '结合已知的线索，作出自己的决定。', 'Consider what you have learned and make your own decision.'],
};

export function chapterContext(sceneId: string | null): { recap: string; goal: string } | null {
  const data = sceneId ? CHAPTERS[sceneId] : null;
  return data ? { recap: tr(data[0], data[1]), goal: tr(data[2], data[3]) } : null;
}
