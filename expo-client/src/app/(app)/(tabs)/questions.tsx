import { MessagesSquare } from 'lucide-react-native';
import { ComingSoon } from '@/components/ComingSoon';

export default function QuestionsScreen() {
  return (
    <ComingSoon
      title="Q&A"
      icon={MessagesSquare}
      message="Ask questions and answer your peers here."
    />
  );
}
