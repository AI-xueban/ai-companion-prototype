import sampleImage from '../../../assets/essay-samples/chinese-persistence-handwritten-v1.png';
import { locations, type Box } from '../EssayShared/algorithmTypes';

// Original fictional teaching example, not a real student's work or an API response.
export const CHINESE_TITLE = '这一次，我没有放弃';
export const CHINESE_REQUIREMENT = ['请以“这一次，我没有放弃”为题，写一篇记叙文。', '写清一件事的起因、经过和结果，突出心理变化。', '运用具体的动作、语言或环境描写，表达真实感受。', '要求：不少于 500 字，不出现真实姓名和学校名称。'];
export const CHINESE_PARAGRAPHS = [
  '放学后的操场被夕阳染成了橘红色，我却一点也高兴不起来。体育老师刚刚宣布，下周要进行一千米跑步测试。想到上次跑到一半就停下来的自己，我悄悄把报名表压在了书包最底下。我不想再看见同学们跑向终点时，自己孤零零站在跑道边的样子。',
  '第二天，我还是跟着同桌来到了操场。他拍了拍我的肩膀，说：“今天不比快慢，我们先试着跑完。”起初，我的脚步还很轻快，可刚跑过第二个弯道，呼吸就乱了，双腿像灌了铅一样沉重。我以经落在最后，心里只剩下一个念头：停下来吧，反正也追不上他们。',
  '我慢慢的放慢脚步，手也垂了下来。跑道旁的一棵小树被风吹得东倒西歪，却始终没有折断。我忽然想起上次没有跑完时，妈妈并没有责怪我，只说：“累的时候可以慢一点，但别急着替自己决定终点。”那句话像一只温暖的手，轻轻推了我一下。',
  '我重新抬起头，把目光放在前面的白线上。先跑到那条线，再跑到下一个弯道。我握紧拳头，配合脚步数着呼吸，汗水顺着下巴滴在校服上。同桌没有催我，只放慢速度陪在旁边。每经过一处标记，我就在心里对自己说：再坚持一小段。这一次，我想亲自跑到终点看看。',
  '最后一圈特别漫长。我终于跑完了，特别高兴，也特别激动。同桌把水递给我，我扶着膝盖笑了。操场还是那个操场，终点的白线却不再那么遥远。我没有超过所有人，也没有刷新纪录，但这一次，我没有在中途离开。',
  '通过这次跑步，让我明白了坚持的重要。原来，勇敢不一定是一下子跑得很快，也可以是喘着气，仍然愿意再迈出一步。那张被我藏起来的报名表，当晚被我重新铺平，放在了书桌最上面。',
];
export const CHINESE_WIDTH = 1140;
// Grid bounds measured on the generated 1140 × 1380 photograph.
const COLS=26, LEFT=76, TOP=205, CELL_X=(1068-76)/26, CELL_Y=(1256-205)/28;
type Glyph = { paragraph:number; index:number; text:string; row:number; col:number };
const glyphs:Glyph[]=[]; let row=0;
CHINESE_PARAGRAPHS.forEach((p,paragraph)=>{let col=2;Array.from(p).forEach((text,index)=>{glyphs.push({paragraph,index,text,row,col});if(++col===COLS){row++;col=0;}});if(col)row++;});
export const CHINESE_HEIGHT = 1380;
export function chineseQuoteLocations(paragraph:number, quote:string) {
  const start=CHINESE_PARAGRAPHS[paragraph].indexOf(quote);
  if(start<0)throw new Error('Demo quote is absent from its paragraph: '+quote);
  const selected=glyphs.filter(g=>g.paragraph===paragraph&&g.index>=start&&g.index<start+quote.length);
  const boxes:Box[]=[];
  for(const g of selected){const prior=boxes[boxes.length-1],x=LEFT+g.col*CELL_X,y=TOP+g.row*CELL_Y;if(prior&&prior.y===y&&Math.abs(prior.x+prior.width-x)<.01)prior.width+=CELL_X;else boxes.push({x,y,width:CELL_X,height:CELL_Y});}
  return locations(boxes);
}
// Photorealistic handwritten demo generated with the built-in image_gen tool.
export const CHINESE_SAMPLE_IMAGE=sampleImage;
