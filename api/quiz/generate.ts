import {
  handleQuizGenerateRequest,
  type ApiRequestLike,
  type ApiResponseLike,
} from '../../server/quizAi';

export default async function handler(
  req: ApiRequestLike,
  res: ApiResponseLike,
): Promise<void> {
  await handleQuizGenerateRequest(req, res);
}
