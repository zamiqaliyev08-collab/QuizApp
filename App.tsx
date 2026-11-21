import { Platform } from 'react-native';
import {useState} from 'react';
import {View,ScrollView,Text,TouchableOpacity,StyleSheet,Alert} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, {Circle} from 'react-native-svg';
const RING=96;
const STROKE=8;
const R= (RING-STROKE)/2;
const CIRC=2*Math.PI*R;

const COLORS = {
  bg: '#F4F2EF',
  surface: '#FFFFFF',
  ink: '#111315',
  inkSoft: '#8A8F98',
  hairline: '#EFEDE9',
  accent: '#111315',
  accentSoft: '#F1F0ED',
  track: '#EDEBE7',
  correct: '#2E7D5B',
  wrong: '#C0453A',
};
function ProgressRing({progress}: {progress: number}) {
    return(
        <Svg width={RING} height={RING}>
            <Circle
            cx={RING/2}
            cy={RING/2}
            r={R}
            stroke={COLORS.track}
            strokeWidth={STROKE}
            fill='none'/>
            <Circle
            cx={RING/2}
            cy={RING/2}
            r={R}
            stroke={COLORS.accent}
            strokeWidth={STROKE}
            fill='none'
            strokeLinecap="round"
            strokeDasharray={CIRC}
            strokeDashoffset={CIRC-progress*CIRC}
            transform={`rotate(-90 ${RING / 2} ${RING / 2})`} />
        </Svg>
    );
}

const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
const RADIUS = { card: 24, option: 16, pill: 999 };
const SHADOW= Platform.select({
    ios: {
        shadowColor: '#1A1A1A',
        shadowOffset: {width:0, height: 6},
        shadowOpacity: 0.06,
        shadowRadius: 16,
    },
    android: {elevation: 3},
    default: {},
});

const SERIF=Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'serif',
});
type Question={
    id: string;
    question: string;
    options: string[];
    correctIndex: number;

};
type Attempt={
    id: string;
    date: string;
    score: number;
    total: number;
};
const EXAMPLE_QUESTIONS: Question[]=[
    {
        id: 'q1',
        question: 'Season after summer',
        options: ['Summer', 'Winter', 'Autumn', 'Spring'],
        correctIndex: 2,
    },
    {
        id: 'q2',
        question: 'Punch with only lead hand',
        options: ['Jab', 'Cross', 'Hook', 'Uppercut'],
        correctIndex: 0,
    },
    {
        id: 'q3',
        question: 'US continent',
        options: ['Europe', 'North America', 'South America', 'Asia'],
        correctIndex:1,
    },
];
export default function App(){
    const[isFinished,setIsFinished]=useState(false);
const [currentQuestionIndex,setCurrentQuestionIndex]=useState(0);
const[answers,setAnswers]=useState<(number | null)>([null,null,null]);
const currentQuestion=EXAMPLE_QUESTIONS[currentQuestionIndex];
const isLastQuestion=currentQuestionIndex===EXAMPLE_QUESTIONS.length-1;
function calculateScore() {
    let score=0;
    answers.forEach((answer,i)=> {
        if(answer===EXAMPLE_QUESTIONS[i].correctIndex) {
            score++;
        }
    });
    return score;
}
function handleSelectAnswer(optionIndex: number) {
    setAnswers((current)=> current.map((answer,i)=>(i===currentQuestionIndex? optionIndex: answer)));
}
async function handleNext() {
    if(isLastQuestion) {
        await saveAttempt(calculateScore());
        setIsFinished(true);
    } else {
        setCurrentQuestionIndex(currentQuestionIndex+1);
    }
}
function handleRestart(){
    setAnswers(EXAMPLE_QUESTIONS.map(()=> null));
    setCurrentQuestionIndex(0);
    setIsFinished(false);
}
async function saveAttempt(score: number) {
    const raw=await AsyncStorage.getItem('attempts');
    const existing: Attempt[]=raw? JSON.parse(raw): [];
    const updated=[
        ...existing, {
            id: Date.now().toString(),
            date: new Date().toISOString(),
            score,
            total: EXAMPLE_QUESTIONS.length,

        },
    ];
    await AsyncStorage.setItem('attempts', JSON.stringify(updated));
    console.log(JSON.stringify(updated));
}
return(
    <ScrollView contentContainerStyle={styles.screen}>
        {isFinished? (
            <View style={styles.card}>
                <Text style={styles.label}> Result </Text>

                <View style={styles.scoreRow}>
                    <View style={{flex: 1}}>
                        <Text style={styles.score}>{calculateScore()}</Text>
                        <Text style={styles.scorePercent}> of {EXAMPLE_QUESTIONS.length} correct</Text>
                    </View>
                    <ProgressRing progress={calculateScore()/EXAMPLE_QUESTIONS.length} />
                </View>
                <Text style={styles.scorePercent}>
                    {((calculateScore()/EXAMPLE_QUESTIONS.length)*100).toFixed(0)}%
                </Text>
                {EXAMPLE_QUESTIONS.map((question)=> (
                    <Text key={question.id}>{question.question}</Text>
                ))}
                <TouchableOpacity style={styles.primaryButton} onPress={handleRestart}> 
                    <Text style={styles.primaryButtonText}>Restart</Text>
                </TouchableOpacity>
                {EXAMPLE_QUESTIONS.map((question,i)=> {
                    const picked=answers[i];
                    const isCorrect=picked===question.correctIndex;
                    return(
                        <View key={question.id} style={styles.reviewRow}>
                            <Text style={styles.reviewQuestion}>{question.question}</Text>
                            <Text style={[styles.reviewAnswer, isCorrect? styles.correctText: styles.wrongText]}>
                                Your answer: {picked===null? 'Skipped': question.options[picked]}
                            </Text>
                            {!isCorrect && (
                                <Text style={styles.correctText}>
                                    Correct: {question.options[question.correctIndex]}
                                </Text>
                    )
                }</View> ); })}
            </View>
        ): (
            <>
            <Text style={styles.label}> Question {currentQuestionIndex+1} of {EXAMPLE_QUESTIONS.length} </Text>
            
            <View style={styles.progressTrack}>
                <View style= {[styles.progressFiil, {
                    width: `$((currentQuestionIndex+1)/EXAMPLE_QUESTIONS.length)*100}%`,
                },
                ]}
                />
                </View>
                <View style={styles.card}> 
                    <Text style={styles.questionText}> {currentQuestion.question}</Text>
                    {currentQuestion.options.map((option,index) => {
                        const isSelected=answers[currentQuestionIndex]===index;
                        return(
                            <TouchableOpacity
                            key={index}
                            style={[styles.option, isSelected&&styles.optionSelected]}
                            onPress={()=>handleSelectAnswer(index)}>
                                <View style={[styles.badge, isSelected&&styles.badgeSelected]}>
                                    <Text style={[styles.badgeText, isSelected&&styles.badgeTextSelected]}>
                                        {String.fromCharCode(65+index)}
                                    </Text>
                                </View>
                                <Text style={styles.optionText}>{option}</Text>
                            </TouchableOpacity>
                        );
                    }
                    )}
                </View>

                <TouchableOpacity style={[styles.primaryButton, isLastQuestion&&styles.primaryButtonDisabled]}
                onPress={handleNext}>
                    <Text style={styles.primaryButtonText}>
                        {isLastQuestion? 'Finish' : 'Next'}
                    </Text>
                </TouchableOpacity>
                </>
        )}
    </ScrollView>
);
}
const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    backgroundColor: COLORS.bg,
    paddingHorizontal: SPACE.xl,
    paddingTop: 72,
    paddingBottom: SPACE.xxl,
  },
  label: {
    fontFamily: SERIF,
    color: COLORS.inkSoft,
    fontSize: 11,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    marginBottom: SPACE.md,
  },
  progressTrack: {
    height: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.track,
    overflow: 'hidden',
    marginBottom: SPACE.xl,
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accent,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.card,
    padding: SPACE.xl,
    ...SHADOW,
  },
  questionText: {
    fontFamily: SERIF,
    color: COLORS.ink,
    fontSize: 22,
    fontWeight: '600',
    lineHeight: 31,
    marginBottom: SPACE.xl,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACE.lg,
    paddingHorizontal: SPACE.lg,
    borderRadius: RADIUS.option,
    backgroundColor: COLORS.bg,
    marginBottom: SPACE.sm,
  },
  optionSelected: {
    backgroundColor: COLORS.ink,
  },
  optionText: {
    flex: 1,
    color: COLORS.ink,
    fontSize: 16,
    lineHeight: 22,
  },
  optionTextSelected: {
    color: COLORS.surface,
  },
  badge: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
    marginRight: SPACE.md,
  },
  badgeSelected: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  badgeText: {
    color: COLORS.inkSoft,
    fontSize: 12,
    fontWeight: '700',
  },
  badgeTextSelected: {
    color: COLORS.surface,
  },
  primaryButton: {
    marginTop: SPACE.xl,
    backgroundColor: COLORS.accent,
    paddingVertical: SPACE.lg,
    borderRadius: RADIUS.option,
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    backgroundColor: COLORS.track,
  },
  primaryButtonText: {
    color: COLORS.surface,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACE.lg,
  },
  score: {
    fontFamily: SERIF,
    color: COLORS.ink,
    fontSize: 56,
    fontWeight: '700',
    lineHeight: 60,
  },
  scoreTotal: {
    color: COLORS.inkSoft,
    fontSize: 20,
    marginLeft: SPACE.sm,
  },
  scorePercent: {
    color: COLORS.inkSoft,
    fontSize: 14,
  },
  reviewRow: {
    borderTopWidth: 1,
    borderTopColor: COLORS.hairline,
    paddingTop: SPACE.md,
    marginTop: SPACE.md,
  },
  reviewQuestion: {
    color: COLORS.ink,
    fontSize: 15,
    lineHeight: 21,
    marginBottom: SPACE.xs,
  },
  reviewAnswer: {
    fontSize: 13,
    lineHeight: 19,
  },
  correctText: {
    color: COLORS.correct,
    fontSize: 13,
    lineHeight: 19,
  },
  wrongText: {
    color: COLORS.wrong,
    fontSize: 13,
    lineHeight: 19,
  },
});