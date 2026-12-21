import chineseResponse from '../../../public/essay-samples/real/chinese/response.json';
import chineseMetadata from '../../../public/essay-samples/real/chinese/metadata.json';
import chineseReviews from '../../../public/essay-samples/real/chinese/reviews.json';
import englishResponse from '../../../public/essay-samples/real/english/response.json';
import englishMetadata from '../../../public/essay-samples/real/english/metadata.json';
import englishReviews from '../../../public/essay-samples/real/english/reviews.json';

// Captured service returns are immutable evidence. UI normalization happens on a copy.
export const RECORDED_COMPOSITIONS=[
 {id:'cn-recorded',language:'chinese',title:'这一次，我没有放弃',response:chineseResponse,metadata:chineseMetadata,reviews:chineseReviews},
 {id:'en-recorded',language:'english',title:'英语学习经验分享',response:englishResponse,metadata:englishMetadata,reviews:englishReviews},
];
