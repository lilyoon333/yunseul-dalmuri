// 소원 시트의 개수 문구(화면과 무관). 걸린 소원의 글은 관리자만 볼 수 있어서 앱은 개수만 다룬다.
export const countLabel = (count) => (count > 0 ? `걸린 소원 ${count}개` : '걸린 소원이 아직 없어요');
