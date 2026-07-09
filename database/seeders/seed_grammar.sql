-- ============================================================
-- Grammar System Seed Data — All Tenses + IELTS Tips
-- ============================================================

USE voc_grammar;


-- ============================================================
-- BANDS
-- ============================================================
DECLARE @FoundationId UNIQUEIDENTIFIER = 'B1111111-1111-1111-1111-111111111111'
DECLARE @StructuresId UNIQUEIDENTIFIER = 'B2222222-2222-2222-2222-222222222222'
DECLARE @IELTSId UNIQUEIDENTIFIER = 'B4444444-4444-4444-4444-444444444444'

IF NOT EXISTS (SELECT 1 FROM GrammarBands WHERE Id = @FoundationId)
    INSERT INTO GrammarBands (Id, Name, Description, [Order]) VALUES
    (@FoundationId, N'Nền tảng', N'Tất cả 12 thì tiếng Anh — từ hiện tại, quá khứ đến tương lai.', 1);

IF NOT EXISTS (SELECT 1 FROM GrammarBands WHERE Id = @StructuresId)
    INSERT INTO GrammarBands (Id, Name, Description, [Order]) VALUES
    (@StructuresId, N'Cấu trúc', N'Câu điều kiện, bị động, câu tường thuật, mệnh đề quan hệ và đảo ngữ.', 2);

IF NOT EXISTS (SELECT 1 FROM GrammarBands WHERE Id = @IELTSId)
    INSERT INTO GrammarBands (Id, Name, Description, [Order]) VALUES
    (@IELTSId, N'Luyện thi IELTS', N'Chiến lược làm bài Writing Task 1, Task 2 và Speaking.', 3);


-- ============================================================
-- TOPICS
-- ============================================================
-- Foundation topics
DECLARE @PresentId UNIQUEIDENTIFIER = 'A1111111-1111-1111-1111-111111111101'
DECLARE @PastId UNIQUEIDENTIFIER = 'A1111111-1111-1111-1111-111111111102'
DECLARE @FutureId UNIQUEIDENTIFIER = 'A1111111-1111-1111-1111-111111111103'

-- Structures topics
DECLARE @ConditionalsId UNIQUEIDENTIFIER = 'A2222222-2222-2222-2222-222222222201'
DECLARE @PassiveId UNIQUEIDENTIFIER = 'A2222222-2222-2222-2222-222222222202'
DECLARE @ClausesId UNIQUEIDENTIFIER = 'A2222222-2222-2222-2222-222222222203'

-- IELTS topics
DECLARE @Wt1Id UNIQUEIDENTIFIER = 'A4444444-4444-4444-4444-444444444401'
DECLARE @Wt2Id UNIQUEIDENTIFIER = 'A4444444-4444-4444-4444-444444444402'
DECLARE @SpeakingId UNIQUEIDENTIFIER = 'A4444444-4444-4444-4444-444444444403'

IF NOT EXISTS (SELECT 1 FROM GrammarTopics WHERE Id = @PresentId)
    INSERT INTO GrammarTopics (Id, BandId, Name, Description) VALUES
    (@PresentId, @FoundationId, N'Thì hiện tại', N'Present Simple, Continuous, Perfect và Perfect Continuous.');

IF NOT EXISTS (SELECT 1 FROM GrammarTopics WHERE Id = @PastId)
    INSERT INTO GrammarTopics (Id, BandId, Name, Description) VALUES
    (@PastId, @FoundationId, N'Thì quá khứ', N'Past Simple, Continuous, Perfect và Perfect Continuous.');

IF NOT EXISTS (SELECT 1 FROM GrammarTopics WHERE Id = @FutureId)
    INSERT INTO GrammarTopics (Id, BandId, Name, Description) VALUES
    (@FutureId, @FoundationId, N'Thì tương lai', N'Will, Going to, Future Continuous và Future Perfect.');

IF NOT EXISTS (SELECT 1 FROM GrammarTopics WHERE Id = @ConditionalsId)
    INSERT INTO GrammarTopics (Id, BandId, Name, Description) VALUES
    (@ConditionalsId, @StructuresId, N'Câu điều kiện', N'Zero, First, Second, Third Conditional và Mixed Conditional.');

IF NOT EXISTS (SELECT 1 FROM GrammarTopics WHERE Id = @PassiveId)
    INSERT INTO GrammarTopics (Id, BandId, Name, Description) VALUES
    (@PassiveId, @StructuresId, N'Bị động & Tường thuật', N'Passive Voice và Reported Speech.');

IF NOT EXISTS (SELECT 1 FROM GrammarTopics WHERE Id = @ClausesId)
    INSERT INTO GrammarTopics (Id, BandId, Name, Description) VALUES
    (@ClausesId, @StructuresId, N'Mệnh đề & Đảo ngữ', N'Relative Clauses và Inversion.');

IF NOT EXISTS (SELECT 1 FROM GrammarTopics WHERE Id = @Wt1Id)
    INSERT INTO GrammarTopics (Id, BandId, Name, Description) VALUES
    (@Wt1Id, @IELTSId, N'Writing Task 1', N'Xu hướng, so sánh và mô tả quy trình.');

IF NOT EXISTS (SELECT 1 FROM GrammarTopics WHERE Id = @Wt2Id)
    INSERT INTO GrammarTopics (Id, BandId, Name, Description) VALUES
    (@Wt2Id, @IELTSId, N'Writing Task 2', N'Dạng Opinion, Discussion và Problem-Solution.');

IF NOT EXISTS (SELECT 1 FROM GrammarTopics WHERE Id = @SpeakingId)
    INSERT INTO GrammarTopics (Id, BandId, Name, Description) VALUES
    (@SpeakingId, @IELTSId, N'Speaking', N'Chiến lược Part 1, Part 2 và Part 3.');


-- ============================================================
-- LESSONS — FOUNDATION: Present Tenses
-- ============================================================
DECLARE @BandId UNIQUEIDENTIFIER
DECLARE @TopicId UNIQUEIDENTIFIER
DECLARE @LessonId UNIQUEIDENTIFIER

-- Lesson 1: Present Simple
SET @TopicId = 'A1111111-1111-1111-1111-111111111101'
SET @LessonId = 'F1111111-1111-1111-1111-111111111101'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Present Simple',
     N'Present Simple (thì hiện tại đơn) diễn tả thói quen, sự thật hiển nhiên và lịch trình cố định. Đây là thì cơ bản nhất trong tiếng Anh, được dùng để nói về những việc xảy ra thường xuyên hoặc luôn đúng.',
     N'Khẳng định: S + V(s/es) | Phủ định: S + do/does + not + V | Nghi vấn: Do/Does + S + V?',
     N'Thêm -es cho động từ kết thúc bằng -s, -sh, -ch, -x, -o. Ví dụ: go → goes, watch → watches, fix → fixes.',
     N'1. Quên thêm -s với ngôi thứ ba số ít: He work → He works. 2. Dùng do/does sai: He doesn''t works → He doesn''t work.',
     1);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'She works in a hospital.', N'Cô ấy làm việc ở một bệnh viện.', N'Hành động thường xuyên — dùng Present Simple.'),
    (NEWID(), @LessonId, N'The sun rises in the east.', N'Mặt trời mọc ở hướng đông.', N'Sự thật hiển nhiên — dùng Present Simple.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111101', @LessonId, 2, N'She ___ (work) in Da Nang and commutes every day.', N'Ngôi thứ ba số ít cần thêm -s/es.', N'She là ngôi thứ ba số ít, nên động từ work thêm -s thành works.', 1);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111101', N'works', 1);
END


-- Lesson 2: Present Continuous
SET @TopicId = 'A1111111-1111-1111-1111-111111111101'
SET @LessonId = 'F1111111-1111-1111-1111-111111111102'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Present Continuous',
     N'Present Continuous (thì hiện tại tiếp diễn) diễn tả hành động đang xảy ra ngay tại thời điểm nói, hoặc một kế hoạch tương lai gần. Thì này nhấn mạnh tính tạm thời của hành động.',
     N'Khẳng định: S + am/is/are + V-ing | Phủ định: S + am/is/are + not + V-ing | Nghi vấn: Am/Is/Are + S + V-ing?',
     N'Dùng thì này với các trạng từ: now, right now, at the moment, today, this week. Một số động từ trạng thái (know, believe, like) không dùng ở tiếp diễn.',
     N'1. Dùng sai với động từ trạng thái: I am knowing → I know. 2. Quên động từ to be: She going → She is going.',
     1);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'She is studying for her IELTS exam this week.', N'Cô ấy đang học cho kỳ thi IELTS trong tuần này.', N'Hành động đang diễn ra trong khoảng thời gian hiện tại — dùng Present Continuous.'),
    (NEWID(), @LessonId, N'I am meeting my tutor tomorrow at 10 AM.', N'Tôi sẽ gặp gia sư vào lúc 10 giờ sáng mai.', N'Kế hoạch tương lai gần — dùng Present Continuous.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111102', @LessonId, 2, N'Right now, they ___ (play) tennis in the park.', N'Hành động đang xảy ra ngay bây giờ.', N'Right now chỉ hành động đang diễn ra, nên dùng are playing.', 1);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111102', N'are playing', 1);
END


-- Lesson 3: Present Perfect
SET @TopicId = 'A1111111-1111-1111-1111-111111111101'
SET @LessonId = 'F1111111-1111-1111-1111-111111111103'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Present Perfect',
     N'Present Perfect (thì hiện tại hoàn thành) nối quá khứ với hiện tại. Dùng để nói về kinh nghiệm, hành động vừa xảy ra, hoặc hành động bắt đầu trong quá khứ và còn tiếp diễn đến hiện tại.',
     N'Khẳng định: S + have/has + V3/ed | Phủ định: S + have/has + not + V3/ed | Nghi vấn: Have/Has + S + V3/ed?',
     N'Dùng ever, never, already, yet, just, since, for với thì này. Since + mốc thời gian; For + khoảng thời gian.',
     N'1. Nhầm với Past Simple: I have seen him yesterday → I saw him yesterday. 2. Quên has với ngôi thứ ba: She have gone → She has gone.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'I have already finished my homework.', N'Tôi đã hoàn thành bài tập về nhà rồi.', N'Already nhấn mạnh hành động vừa hoàn thành — dùng Present Perfect.'),
    (NEWID(), @LessonId, N'She has lived in London for five years.', N'Cô ấy đã sống ở London được năm năm.', N'Hành động bắt đầu trong quá khứ và còn tiếp diễn — dùng Present Perfect với for.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111103', @LessonId, 2, N'She ___ (live) in this city since 2019.', N'Since + mốc thời gian — dùng thì hoàn thành.', N'Since 2019 chỉ thời gian bắt đầu, nên dùng has lived (hiện tại hoàn thành).', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111103', N'has lived', 1);
END


-- Lesson 4: Present Perfect Continuous
SET @TopicId = 'A1111111-1111-1111-1111-111111111101'
SET @LessonId = 'F1111111-1111-1111-1111-111111111104'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Present Perfect Continuous',
     N'Present Perfect Continuous (thì hiện tại hoàn thành tiếp diễn) nhấn mạnh hành động bắt đầu trong quá khứ, kéo dài đến hiện tại và có thể còn tiếp tục. Thì này thường dùng để nhấn mạnh TÍNH LIÊN TỤC hoặc KẾT QUẢ của hành động.',
     N'Khẳng định: S + have/has + been + V-ing | Phủ định: S + have/has + not + been + V-ing | Nghi vấn: Have/Has + S + been + V-ing?',
     N'Dùng for + khoảng thời gian hoặc since + mốc thời gian. Khác với Present Perfect: nhấn mạnh quá trình, không phải kết quả.',
     N'1. Dùng với động từ trạng thái: I have been knowing → I have known. 2. Nhầm với Present Perfect: nhấn mạnh kết quả thì dùng Present Perfect, nhấn mạnh quá trình thì dùng Present Perfect Continuous.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'She has been studying English for three hours.', N'Cô ấy đã học tiếng Anh được ba tiếng rồi.', N'Nhấn mạnh quá trình học liên tục — dùng Present Perfect Continuous.'),
    (NEWID(), @LessonId, N'They have been waiting for the bus since 8 AM.', N'Họ đã đợi xe buýt từ 8 giờ sáng.', N'Hành động chờ đợi kéo dài đến hiện tại — dùng Present Perfect Continuous.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111104', @LessonId, 2, N'He ___ (study) for the exam, so he looks exhausted.', N'Nhấn mạnh quá trình dẫn đến kết quả hiện tại.', N'Dùng has been studying để nhấn mạnh việc học liên tục dẫn đến kiệt sức.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111104', N'has been studying', 1);
END


-- ============================================================
-- LESSONS — FOUNDATION: Past Tenses
-- ============================================================

-- Lesson 5: Past Simple
SET @TopicId = 'A1111111-1111-1111-1111-111111111102'
SET @LessonId = 'F1111111-1111-1111-1111-111111111201'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Past Simple',
     N'Past Simple (thì quá khứ đơn) diễn tả hành động đã kết thúc hoàn toàn trong quá khứ. Đây là thì quan trọng nhất trong IELTS Writing Task 1 khi mô tả số liệu trong quá khứ.',
     N'Khẳng định: S + V2/ed | Phủ định: S + did + not + V | Nghi vấn: Did + S + V?',
     N'Chú ý động từ bất quy tắc: go → went, buy → bought, see → saw. Học thuộc bảng động từ bất quy tắc. Trong Writing Task 1, nếu số liệu là năm cũ, hãy dùng Past Simple.',
     N'1. Dùng sai dạng quá khứ: He go → He went. 2. Did + V-ed sai: He didn''t went → He didn''t go.',
     1);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'The population increased significantly in 2005.', N'Dân số tăng đáng kể vào năm 2005.', N'Hành động đã kết thúc trong quá khứ — dùng Past Simple.'),
    (NEWID(), @LessonId, N'She bought a new car last week.', N'Cô ấy đã mua một chiếc xe mới tuần trước.', N'Last week là dấu hiệu của Past Simple.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111201', @LessonId, 2, N'They ___ (go) to Da Nang last summer.', N'Last summer chỉ thời gian trong quá khứ.', N'Go là động từ bất quy tắc: go → went.', 1);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111201', N'went', 1);
END


-- Lesson 6: Past Continuous
SET @TopicId = 'A1111111-1111-1111-1111-111111111102'
SET @LessonId = 'F1111111-1111-1111-1111-111111111202'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Past Continuous',
     N'Past Continuous (thì quá khứ tiếp diễn) diễn tả hành động đang xảy ra tại một thời điểm cụ thể trong quá khứ. Thường dùng với when/while để nói về hành động xen vào.',
     N'Khẳng định: S + was/were + V-ing | Phủ định: S + was/were + not + V-ing | Nghi vấn: Was/Were + S + V-ing?',
     N'Khác biệt: Past Simple cho hành động ngắn, Past Continuous cho hành động dài nền. While + Past Continuous, When + Past Simple.',
     N'1. Chia was/were sai chủ ngữ: They was sleeping → They were sleeping. 2. Dùng Past Simple cho hành động nền: While I studied → While I was studying.',
     1);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'While I was studying, the phone rang.', N'Trong khi tôi đang học, điện thoại reo.', N'Studying là hành động nền (dài), rang là hành động xen vào (ngắn).'),
    (NEWID(), @LessonId, N'They were watching TV when I arrived.', N'Họ đang xem TV khi tôi đến.', N'Watching là hành động đang diễn ra, arrived là hành động xen vào.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111202', @LessonId, 3, N'Correct: "They was very tired after the trip."', N'Kiểm tra chủ ngữ số nhiều.', N'They là số nhiều, nên dùng were thay vì was.', 1);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111202', N'They were very tired after the trip.', 1);
END


-- Lesson 7: Past Perfect
SET @TopicId = 'A1111111-1111-1111-1111-111111111102'
SET @LessonId = 'F1111111-1111-1111-1111-111111111203'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Past Perfect',
     N'Past Perfect (thì quá khứ hoàn thành) diễn tả hành động xảy ra TRƯỚC một hành động khác trong quá khứ. Dùng để làm rõ thứ tự sự việc. Thường xuất hiện trong câu chuyện kể và IELTS Writing Task 2.',
     N'Khẳng định: S + had + V3/ed | Phủ định: S + had + not + V3/ed | Nghi vấn: Had + S + V3/ed?',
     N'Dùng Past Perfect cho hành động xảy ra trước, Past Simple cho hành động xảy ra sau. Từ khóa: by the time, before, after, already, just, never.',
     N'1. Dùng Past Simple cho cả hai: After I ate dinner, I went out → After I HAD EATEN dinner, I went out (không sai nhưng Past Perfect rõ ràng hơn). 2. Dùng Past Perfect khi không cần thiết.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'She had already left when I arrived.', N'Cô ấy đã rời đi trước khi tôi đến.', N'Left xảy ra trước arrived — dùng Past Perfect.'),
    (NEWID(), @LessonId, N'By the time we got to the station, the train had departed.', N'Khi chúng tôi đến ga, tàu đã rời đi.', N'Departed xảy ra trước got — dùng Past Perfect.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111203', @LessonId, 2, N'When I arrived, the meeting ___ (already/start).', N'Hành động đã xảy ra trước một hành động khác trong quá khứ.', N'Start xảy ra trước arrive trong quá khứ, nên dùng had already started.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111203', N'had already started', 1);
END


-- Lesson 8: Past Perfect Continuous
SET @TopicId = 'A1111111-1111-1111-1111-111111111102'
SET @LessonId = 'F1111111-1111-1111-1111-111111111204'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Past Perfect Continuous',
     N'Past Perfect Continuous (thì quá khứ hoàn thành tiếp diễn) nhấn mạnh hành động đã diễn ra liên tục TRƯỚC một thời điểm hoặc hành động khác trong quá khứ. Thường dùng để giải thích nguyên nhân của một trạng thái trong quá khứ.',
     N'Khẳng định: S + had + been + V-ing | Phủ định: S + had + not + been + V-ing | Nghi vấn: Had + S + been + V-ing?',
     N'Dùng thì này khi muốn nhấn mạnh THỜI GIAN diễn ra hoặc NGUYÊN NHÂN của một kết quả trong quá khứ.',
     N'1. Nhầm với Past Perfect: Past Perfect nhấn mạnh KẾT QUẢ, Past Perfect Continuous nhấn mạnh QUÁ TRÌNH. 2. Dùng với động từ trạng thái: had been knowing → had known.',
     3);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'She was exhausted because she had been working all day.', N'Cô ấy kiệt sức vì đã làm việc cả ngày.', N'Had been working nhấn mạnh quá trình làm việc liên tục dẫn đến kiệt sức.'),
    (NEWID(), @LessonId, N'They had been waiting for two hours before the bus arrived.', N'Họ đã đợi hai tiếng trước khi xe buýt đến.', N'Nhấn mạnh khoảng thời gian chờ đợi trước một hành động khác.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111204', @LessonId, 2, N'His eyes were red because he ___ (cry).', N'Nhấn mạnh quá trình dẫn đến kết quả.', N'Cry diễn ra liên tục trước đó, nên dùng had been crying.', 3);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111204', N'had been crying', 1);
END


-- ============================================================
-- LESSONS — FOUNDATION: Future Tenses
-- ============================================================

-- Lesson 9: Future Simple (will)
SET @TopicId = 'A1111111-1111-1111-1111-111111111103'
SET @LessonId = 'F1111111-1111-1111-1111-111111111301'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Future Simple (will)',
     N'Will + V dùng để diễn tả quyết định tức thời, dự đoán không có bằng chứng, lời hứa hoặc đề nghị. Đây là cách đơn giản nhất để nói về tương lai.',
     N'Khẳng định: S + will + V | Phủ định: S + will + not (won''t) + V | Nghi vấn: Will + S + V?',
     N'Will thường đi với: probably, definitely, maybe, I think, I hope, I promise. Phân biệt: will (quyết định tại chỗ) vs going to (kế hoạch từ trước).',
     N'1. Will + V-ing sai: I will going → I will go. 2. Dùng will cho kế hoạch đã định từ trước: nên dùng going to.',
     1);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'I will help you with your homework.', N'Tôi sẽ giúp bạn làm bài tập.', N'Lời hứa — dùng will.'),
    (NEWID(), @LessonId, N'I think it will rain tomorrow.', N'Tôi nghĩ ngày mai trời sẽ mưa.', N'Dự đoán không có bằng chứng — dùng will.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
     ('E1111111-1111-1111-1111-111111111301', @LessonId, 1, N'Don''t worry, I ___ help you carry those bags.', N'', N'Lời đề nghị/hứa giúp đỡ — dùng will.', 1);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111301', N'will', 1);
END


-- Lesson 10: Going to
SET @TopicId = 'A1111111-1111-1111-1111-111111111103'
SET @LessonId = 'F1111111-1111-1111-1111-111111111302'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Going to',
     N'Be going to + V dùng cho kế hoạch đã được quyết định trước thời điểm nói, hoặc dự đoán có bằng chứng ở hiện tại. Going to nhấn mạnh ý ĐỊNH và sự CHUẨN BỊ.',
     N'Khẳng định: S + am/is/are + going to + V | Phủ định: S + am/is/are + not + going to + V | Nghi vấn: Am/Is/Are + S + going to + V?',
     N'Phân biệt: will (quyết định tại chỗ) vs going to (kế hoạch từ trước). Nhìn vào bằng chứng — có dấu hiệu rõ ràng thì dùng going to.',
     N'1. Quên be: She going to → She IS going to. 2. Going to + V-ing sai: I am going to studying → I am going to study.',
     1);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'She is going to study in the UK next year.', N'Cô ấy sẽ đi du học Anh năm tới.', N'Kế hoạch đã được quyết định từ trước — dùng going to.'),
    (NEWID(), @LessonId, N'Look at those dark clouds! It is going to rain.', N'Nhìn những đám mây đen kìa! Trời sắp mưa.', N'Dự đoán có bằng chứng (mây đen) — dùng going to.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
     ('E1111111-1111-1111-1111-111111111302', @LessonId, 1, N'They have already bought tickets. They ___ visit Japan next month.', N'', N'Có vé rồi — kế hoạch từ trước, dùng going to.', 1);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111302', N'are going to', 1);
END


-- Lesson 11: Future Continuous
SET @TopicId = 'A1111111-1111-1111-1111-111111111103'
SET @LessonId = 'F1111111-1111-1111-1111-111111111303'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Future Continuous',
     N'Future Continuous (thì tương lai tiếp diễn) diễn tả hành động sẽ đang xảy ra tại một thời điểm cụ thể trong tương lai. Dùng để nói về hành động đã được lên lịch hoặc dự đoán sẽ đang diễn ra.',
     N'Khẳng định: S + will + be + V-ing | Phủ định: S + will + not + be + V-ing | Nghi vấn: Will + S + be + V-ing?',
     N'Thường dùng với: at this time tomorrow, this time next week, by then. Trong IELTS Speaking, dùng để trả lời câu hỏi về kế hoạch tương lai một cách tự nhiên hơn.',
     N'1. Quên be: I will working → I will be working. 2. Nhầm với Future Simple: Future Continuous cho hành động đang xảy ra, không phải hành động đơn thuần.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'This time next week, I will be flying to London.', N'Giờ này tuần sau, tôi sẽ đang bay đến London.', N'Hành động sẽ đang xảy ra tại thời điểm cụ thể trong tương lai.'),
    (NEWID(), @LessonId, N'She will be waiting for you at the airport.', N'Cô ấy sẽ đang đợi bạn ở sân bay.', N'Hành động sẽ đang diễn ra tại sân bay.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111303', @LessonId, 2, N'At 8 PM tonight, I ___ (watch) my favorite show.', N'Thời điểm cụ thể trong tương lai — hành động đang xảy ra.', N'At 8 PM tonight là thời điểm cụ thể, nên dùng will be watching.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111303', N'will be watching', 1);
END


-- Lesson 12: Future Perfect
SET @TopicId = 'A1111111-1111-1111-1111-111111111103'
SET @LessonId = 'F1111111-1111-1111-1111-111111111304'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Future Perfect',
     N'Future Perfect (thì tương lai hoàn thành) diễn tả hành động sẽ HOÀN THÀNH trước một thời điểm hoặc hành động khác trong tương lai. Đây là thì quan trọng để đạt band cao trong IELTS.',
     N'Khẳng định: S + will + have + V3/ed | Phủ định: S + will + not + have + V3/ed | Nghi vấn: Will + S + have + V3/ed?',
     N'Từ khóa: by the time, by + thời gian, by then, before. Trong IELTS Writing Task 2, dùng Future Perfect để dự đoán kết quả.',
     N'1. Quên have + V3: I will finish → I will have finished (không đúng nghĩa hoàn thành). 2. Dùng khi không có mốc thời gian trước.',
     3);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'By 2026, she will have graduated from university.', N'Vào năm 2026, cô ấy sẽ đã tốt nghiệp đại học.', N'Hành động tốt nghiệp sẽ hoàn thành trước năm 2026.'),
    (NEWID(), @LessonId, N'By the time you arrive, I will have finished cooking.', N'Khi bạn đến nơi, tôi sẽ đã nấu xong.', N'Nấu ăn sẽ hoàn thành trước khi bạn đến.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E1111111-1111-1111-1111-111111111304', @LessonId, 2, N'By next month, they ___ (save) enough money for a car.', N'By next month = trước tháng sau.', N'By + mốc tương lai — dùng Future Perfect: will have saved.', 3);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E1111111-1111-1111-1111-111111111304', N'will have saved', 1);
END


-- ============================================================
-- LESSONS — STRUCTURES: Conditionals
-- ============================================================

-- Lesson 13: Zero Conditional
SET @TopicId = 'A2222222-2222-2222-2222-222222222201'
SET @LessonId = 'F2222222-2222-2222-2222-222222222201'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Zero Conditional',
     N'Zero Conditional diễn tả sự thật hiển nhiên, chân lý khoa học hoặc thói quen luôn đúng. Khi điều kiện xảy ra thì kết quả luôn xảy ra — 100% chắc chắn.',
     N'If + present simple, present simple.',
     N'Có thể thay If bằng When mà không đổi nghĩa. Ví dụ: When you heat ice, it melts. = If you heat ice, it melts.',
     N'Dùng will trong mệnh đề chính: If you heat ice, it will melt → sai, phải dùng hiện tại đơn cho cả hai vế.',
     1);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'If you heat ice, it melts.', N'Nếu bạn đun nóng đá, nó sẽ tan chảy.', N'Sự thật hiển nhiên — Zero Conditional.'),
    (NEWID(), @LessonId, N'When I am tired, I drink coffee.', N'Khi tôi mệt, tôi uống cà phê.', N'Thói quen — Zero Conditional.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E2222222-2222-2222-2222-222222222201', @LessonId, 2, N'If you ___ (not/water) plants, they die.', N'Sự thật hiển nhiên.', N'Đây là chân lý — dùng don''t water.', 1);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E2222222-2222-2222-2222-222222222201', N'don''t water', 1);
END


-- Lesson 14: First Conditional
SET @TopicId = 'A2222222-2222-2222-2222-222222222201'
SET @LessonId = 'F2222222-2222-2222-2222-222222222202'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'First Conditional',
     N'First Conditional diễn tả tình huống có thật hoặc có khả năng xảy ra trong tương lai. Kết quả phụ thuộc vào điều kiện — nếu điều kiện xảy ra thì kết quả sẽ xảy ra (khoảng 50-90% khả năng).',
     N'If + present simple, will + V (base).',
     N'Có thể dùng: unless (if not), as long as, provided that. Unless you study = If you don''t study.',
     N'Dùng will trong mệnh đề IF: If I will study → If I study (sai). Will chỉ được dùng ở mệnh đề chính.',
     1);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'If it rains tomorrow, I will stay at home.', N'Nếu ngày mai trời mưa, tôi sẽ ở nhà.', N'Tình huống có khả năng xảy ra — First Conditional.'),
    (NEWID(), @LessonId, N'If you study hard, you will pass the IELTS exam.', N'Nếu bạn học chăm chỉ, bạn sẽ đỗ kỳ thi IELTS.', N'First Conditional cho cơ hội thực tế.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E2222222-2222-2222-2222-222222222202', @LessonId, 2, N'If she ___ (study) harder, she will get a high score.', N'Điều kiện ở hiện tại.', N'Mệnh đề If dùng hiện tại đơn: studies.', 1);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E2222222-2222-2222-2222-222222222202', N'studies', 1);
END


-- Lesson 15: Second Conditional
SET @TopicId = 'A2222222-2222-2222-2222-222222222201'
SET @LessonId = 'F2222222-2222-2222-2222-222222222203'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Second Conditional',
     N'Second Conditional diễn tả tình huống KHÔNG CÓ THẬT hoặc KHÓ XẢY RA ở hiện tại/tương lai. Đây là "giả định" — điều trái với thực tế. Rất phổ biến trong IELTS Speaking Part 2.',
     N'If + past simple, would + V (base).',
     N'Dùng were cho tất cả chủ ngữ (If I were..., If he were...). Đây là dạng giả định — không dùng was.',
     N'1. Dùng would trong mệnh đề If: If I would have → If I had. 2. Dùng was thay were: If I was you → If I were you.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'If I had more time, I would learn another language.', N'Nếu tôi có nhiều thời gian hơn, tôi sẽ học một ngôn ngữ khác.', N'Tôi không có nhiều thời gian (trái thực tế) — Second Conditional.'),
    (NEWID(), @LessonId, N'If I were you, I would apply for that job.', N'Nếu tôi là bạn, tôi sẽ nộp đơn xin việc đó.', N'Lời khuyên giả định — Second Conditional.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E2222222-2222-2222-2222-222222222203', @LessonId, 2, N'If he studied harder, he ___ (pass) the exam.', N'Giả định — trái với thực tế hiện tại.', N'This is hypothetical, so use would + V: would pass.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E2222222-2222-2222-2222-222222222203', N'would pass', 1);
END


-- Lesson 16: Third Conditional
SET @TopicId = 'A2222222-2222-2222-2222-222222222201'
SET @LessonId = 'F2222222-2222-2222-2222-222222222204'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Third Conditional',
     N'Third Conditional diễn tả tình huống KHÔNG CÓ THẬT TRONG QUÁ KHỨ — điều đáng lẽ đã xảy ra nhưng đã không xảy ra. Dùng để diễn tả sự hối tiếc hoặc chỉ trích. Thể hiện band cao trong IELTS.',
     N'If + past perfect (had + V3), would + have + V3/ed.',
     N'Có thể dùng could have hoặc might have thay cho would have để diễn tả khả năng. Dùng trong Writing Task 2 để phân tích kịch bản giả định.',
     N'1. Trộn với Second Conditional: If I had known, I would tell → If I had known, I WOULD HAVE TOLD. 2. Dùng would trong mệnh đề If.',
     3);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'If I had studied harder, I would have passed the exam.', N'Nếu tôi đã học chăm hơn, tôi đã đỗ kỳ thi.', N'Thực tế: tôi đã không học chăm và đã trượt — Third Conditional.'),
    (NEWID(), @LessonId, N'If she had left earlier, she would have caught the train.', N'Nếu cô ấy đã đi sớm hơn, cô ấy đã kịp tàu.', N'Thực tế: cô ấy đã không đi sớm và đã lỡ tàu.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E2222222-2222-2222-2222-222222222204', @LessonId, 2, N'If we ___ (leave) earlier, we would have avoided the traffic jam.', N'Giả định trong quá khứ.', N'If + past perfect: had left.', 3);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E2222222-2222-2222-2222-222222222204', N'had left', 1);
END


-- ============================================================
-- LESSONS — STRUCTURES: Passive & Reported Speech
-- ============================================================

-- Lesson 17: Passive Voice
SET @TopicId = 'A2222222-2222-2222-2222-222222222202'
SET @LessonId = 'F2222222-2222-2222-2222-222222222301'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Passive Voice',
     N'Passive Voice (thể bị động) nhấn mạnh hành động hoặc người nhận hành động, thay vì người thực hiện. Rất quan trọng trong IELTS Writing Task 1 (mô tả quy trình) — "First, the coffee beans are harvested."',
     N'Be + V3/ed (by + agent). Be chia theo thì của câu chủ động.',
     N'Bí quyết: xác định tân ngữ → đưa lên đầu → thêm Be + V3. Trong Writing Task 1, dùng bị động để mô tả quy trình (it is grown, it is processed, it is exported).',
     N'1. Quên Be: It grown in Brazil → It IS grown in Brazil. 2. Sai thì của Be: The car was make → The car was made. 3. Giữ nguyên tân ngữ ở vị trí cũ.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'Coffee is grown in many tropical countries.', N'Cà phê được trồng ở nhiều quốc gia nhiệt đới.', N'Bị động thì hiện tại đơn: is + V3.'),
    (NEWID(), @LessonId, N'The bridge was built in 2010.', N'Cây cầu được xây dựng vào năm 2010.', N'Bị động thì quá khứ đơn: was + V3.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E2222222-2222-2222-2222-222222222301', @LessonId, 2, N'The report ___ (write) by the marketing team last week.', N'Chuyển sang bị động thì quá khứ.', N'Last week chỉ quá khứ — was written.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E2222222-2222-2222-2222-222222222301', N'was written', 1);
END


-- Lesson 18: Reported Speech
SET @TopicId = 'A2222222-2222-2222-2222-222222222202'
SET @LessonId = 'F2222222-2222-2222-2222-222222222302'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Reported Speech',
     N'Reported Speech (câu tường thuật) dùng để thuật lại lời nói của người khác. Khi động từ tường thuật ở quá khứ (said, told), thì của động từ lùi một bậc: hiện tại → quá khứ, quá khứ → quá khứ hoàn thành.',
     N'S + said (that) + S + V (lùi thì). S + told + O + (that) + S + V (lùi thì).',
     N'Lùi thì: is → was, have → had, will → would, can → could. Trạng từ: here → there, now → then, today → that day, tomorrow → the next day.',
     N'1. Quên lùi thì: She said she is tired → She said she WAS tired. 2. Nhầm said/told: She told me that... (có tân ngữ), She said that... (không có tân ngữ).',
     3);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'She said, "I am tired." → She said that she was tired.', N'Cô ấy nói rằng cô ấy mệt.', N'Lùi thì: am → was.'),
    (NEWID(), @LessonId, N'He said, "I will call you tomorrow." → He said that he would call me the next day.', N'Anh ấy nói rằng anh ấy sẽ gọi tôi vào ngày hôm sau.', N'Lùi thì: will → would; tomorrow → the next day.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E2222222-2222-2222-2222-222222222302', @LessonId, 3, N'She said: "I have finished my work." → She said that she ___ her work.', N'Lùi thì hiện tại hoàn thành.', N'Have finished → had finished.', 3);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E2222222-2222-2222-2222-222222222302', N'had finished', 1);
END


-- ============================================================
-- LESSONS — STRUCTURES: Clauses & Inversion
-- ============================================================

-- Lesson 19: Relative Clauses
SET @TopicId = 'A2222222-2222-2222-2222-222222222203'
SET @LessonId = 'F2222222-2222-2222-2222-222222222401'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Relative Clauses',
     N'Mệnh đề quan hệ (Relative Clause) bổ sung thông tin cho danh từ đứng trước. Dùng who (người), which (vật), that (người/vật), where (nơi chốn), when (thời gian), whose (sở hữu).',
     N'Danh từ + who/which/that/where/when/whose + mệnh đề.',
     N'That thay được cho who/which trong mệnh đề xác định (defining). Non-defining clause dùng dấu phẩy và không dùng that. Trong IELTS Writing, dùng mệnh đề quan hệ để viết câu phức — giúp tăng điểm.',
     N'1. Which cho người: The woman which → The woman WHO. 2. Who cho vật: The car who → The car WHICH. 3. Thừa đại từ: The book which I bought IT → bỏ IT.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'The woman who called you is my manager.', N'Người phụ nữ đã gọi cho bạn là quản lý của tôi.', N'Who thay thế cho "the woman" (người).'),
    (NEWID(), @LessonId, N'The book that I borrowed was very useful.', N'Cuốn sách tôi đã mượn rất hữu ích.', N'That thay thế cho "the book" (vật).');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E2222222-2222-2222-2222-222222222401', @LessonId, 2, N'The woman ___ called you is my manager.', N'Người — không phải vật.', N'Dùng who cho người.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E2222222-2222-2222-2222-222222222401', N'who', 1);
END


-- Lesson 20: Inversion
SET @TopicId = 'A2222222-2222-2222-2222-222222222203'
SET @LessonId = 'F2222222-2222-2222-2222-222222222402'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Inversion',
     N'Inversion (đảo ngữ) đảo vị trí chủ ngữ và trợ động từ để nhấn mạnh. Thường dùng sau: Never, Rarely, Seldom, Not only... but also, Only when, No sooner... than. Là cấu trúc band cao trong IELTS.',
     N'Never/Rarely/Not only + trợ động từ + S + V.',
     N'Đảo ngữ với Not only... but also: Not only does she speak English, but she also speaks French. Với No sooner: No sooner had I arrived than the meeting started (ngay khi... thì...).',
     N'1. Không đảo trợ động từ: Never I have seen → Never HAVE I seen. 2. Nhầm dạng: Only when I arrived THEN I knew → Only when I arrived did I know.',
     3);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'Never have I seen such a beautiful sunset.', N'Chưa bao giờ tôi thấy hoàng hôn đẹp như vậy.', N'Never đứng đầu câu — đảo have lên trước I.'),
    (NEWID(), @LessonId, N'Not only does she speak English, but she also speaks French.', N'Cô ấy không chỉ nói tiếng Anh mà còn nói tiếng Pháp.', N'Not only ở đầu câu — đảo does lên trước she.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E2222222-2222-2222-2222-222222222402', @LessonId, 3, N'Correct: "Rarely I have felt so happy."', N'Rarely ở đầu câu cần đảo ngữ.', N'Rarely + have + I = Rarely have I felt so happy.', 3);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E2222222-2222-2222-2222-222222222402', N'Rarely have I felt so happy.', 1);
END


-- ============================================================
-- LESSONS — IELTS: Writing Task 1
-- ============================================================

-- Lesson 21: Describing Trends
SET @TopicId = 'A4444444-4444-4444-4444-444444444401'
SET @LessonId = 'F4444444-4444-4444-4444-444444444401'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Describing Trends — Xu hướng',
     N'Trong IELTS Writing Task 1, bạn cần mô tả xu hướng của biểu đồ (line graph, bar chart). Sử dụng động từ chỉ sự thay đổi: increase, rise, grow, go up (tăng); decrease, decline, drop, fall (giảm); remain stable, stay unchanged (không đổi).',
     N'There + be + a/an + adj + noun + in + (danh từ) + (thời gian). Ví dụ: There was a significant increase in sales in 2020.',
     N'Học thuộc: slight (nhẹ), gradual (dần dần), steady (đều đặn), significant (đáng kể), sharp (mạnh), dramatic (mạnh mẽ). Dùng đúng giới từ: increase BY + số, increase TO + mốc. Past Simple cho số liệu quá khứ, Present Perfect cho xu hướng đến hiện tại.',
     N'1. Dùng sai giới từ: increased BY 20% (đúng), increased IN 20% (sai). 2. Thiếu mạo từ: There was significant increase → a significant increase.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'There was a sharp increase in the number of tourists from 2010 to 2015.', N'Đã có một sự gia tăng mạnh về số lượng khách du lịch từ 2010 đến 2015.', N'Sharp + increase diễn tả sự tăng mạnh.'),
    (NEWID(), @LessonId, N'The figure then experienced a gradual decline over the next three years.', N'Con số sau đó trải qua sự sụt giảm dần dần trong ba năm tiếp theo.', N'Gradual decline diễn tả giảm từ từ.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E4444444-4444-4444-4444-444444444401', @LessonId, 2, N'There was a ___ (dramatic) increase in sales, rising from 100 to 500 units.', N'Cần trạng từ/tính từ diễn tả mức độ.', N'Dùng dramatic (tính từ) trước increase.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444401', N'dramatic', 1);
END


-- Lesson 22: Comparing Data
SET @TopicId = 'A4444444-4444-4444-4444-444444444401'
SET @LessonId = 'F4444444-4444-4444-4444-444444444402'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Comparing Data — So sánh số liệu',
     N'So sánh là kỹ năng cốt lõi trong Task 1. Dùng so sánh hơn (more than, as many as, twice as high as) và các cụm từ như in comparison with, compared to, while, whereas.',
     N'X + verb + comparative + than + Y. Ví dụ: The number of men was significantly higher than that of women.',
     N'Dùng "that of" và "those of" để tránh lặp danh từ: The figure for gold was higher than THAT FOR silver. Các cấu trúc band cao: X accounted for the largest proportion, X was the second highest.',
     N'1. Thiếu that of/those of: The price of gold was higher than silver → higher than THAT OF silver. 2. Nhầm as...as với so sánh hơn: twice as high as (đúng), twice higher as (sai).',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'The number of female students was twice as high as that of male students.', N'Số lượng sinh viên nữ cao gấp đôi so với sinh viên nam.', N'Twice as high as — so sánh gấp đôi.'),
    (NEWID(), @LessonId, N'While the sales of product A increased sharply, those of product B remained unchanged.', N'Trong khi doanh số sản phẩm A tăng mạnh, doanh số sản phẩm B không đổi.', N'Those of thay thế cho the sales để tránh lặp từ.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E4444444-4444-4444-4444-444444444402', @LessonId, 2, N'The price of oil was twice ___ that of gas in 2020.', N'Dùng cấu trúc so sánh gấp đôi.', N'Twice as high as — so sánh gấp đôi.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444402', N'as high as', 1);
END


-- Lesson 23: Process Description
SET @TopicId = 'A4444444-4444-4444-4444-444444444401'
SET @LessonId = 'F4444444-4444-4444-4444-444444444403'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Process Description — Mô tả quy trình',
     N'Bài Task 1 dạng process (quy trình) yêu cầu mô tả các bước theo trình tự. Điểm quan trọng: dùng thể bị động (is grown, is harvested, is delivered) và từ nối chỉ thứ tự (first, next, then, after that, finally).',
     N'First, S + is/are + V3. Subsequently, S + is/are + V3. Finally, S + is/are + V3.',
     N'Chia quy trình thành 2-3 đoạn (VD: trước khi sản xuất → sản xuất → sau sản xuất). Dùng: The process begins with..., The next step involves..., At the final stage... Không cần kết luận cho process.',
     N'1. Chủ động sai: Next, they grow the beans → Next, the beans ARE GROWN. 2. Thiếu mạo từ: process begins → THE process begins.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'First, the coffee beans are harvested by hand. Then, they are dried in the sun.', N'Đầu tiên, hạt cà phê được thu hoạch bằng tay. Sau đó, chúng được phơi khô dưới nắng.', N'Thể bị động mô tả quy trình.'),
    (NEWID(), @LessonId, N'At the final stage, the coffee is packaged and shipped to retailers.', N'Ở giai đoạn cuối, cà phê được đóng gói và vận chuyển đến các nhà bán lẻ.', N'Bị động thì hiện tại đơn.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E4444444-4444-4444-4444-444444444403', @LessonId, 2, N'After the coffee beans ___ (harvest), they are dried in the sun.', N'Dùng bị động.', N'Beans là vật được thu hoạch — are harvested.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444403', N'are harvested', 1);
END


-- ============================================================
-- LESSONS — IELTS: Writing Task 2
-- ============================================================

-- Lesson 24: Opinion Essays
SET @TopicId = 'A4444444-4444-4444-4444-444444444402'
SET @LessonId = 'F4444444-4444-4444-4444-444444444501'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Opinion Essays — Bài viết quan điểm',
     N'Opinion Essay (Agree or Disagree) yêu cầu bạn đưa ra quan điểm rõ ràng và bảo vệ nó. Cấu trúc: Introduction → Body 1 (luận điểm 1) → Body 2 (luận điểm 2) → Conclusion. Cần sử dụng ngôn ngữ học thuật và cấu trúc band cao.',
     N'Introduction: I firmly believe that... / In my opinion... Body: Firstly, ... Moreover, ... / Furthermore, ... Conclusion: In conclusion, ... / To summarize, ...',
     N'Dùng từ nối đa dạng: However, Nevertheless, On the one hand, On the other hand, As a result, Consequently. Tránh dùng "In my opinion" nhiều lần — thay bằng "From my perspective", "It seems to me that".',
     N'1. Quan điểm không rõ ràng: nên chọn một phía rõ ràng. 2. Thiếu ví dụ cụ thể: luôn kèm ví dụ sau luận điểm. 3. Dùng từ thông tục: good → beneficial/advantageous, bad → detrimental/harmful.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'I firmly believe that governments should invest more in renewable energy sources, such as solar and wind power.', N'Tôi tin rằng chính phủ nên đầu tư nhiều hơn vào năng lượng tái tạo.', N'Câu mở đầu thể hiện quan điểm mạnh mẽ.'),
    (NEWID(), @LessonId, N'From my perspective, the benefits of online education far outweigh its drawbacks.', N'Theo quan điểm của tôi, lợi ích của giáo dục trực tuyến vượt xa nhược điểm của nó.', N'Cụm từ band cao: From my perspective, far outweigh.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E4444444-4444-4444-4444-444444444501', @LessonId, 2, N'I ___ believe that technology has improved our quality of life significantly.', N'Thể hiện quan điểm mạnh mẽ.', N'Firmly (mạnh mẽ) + believe là cụm band cao.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444501', N'firmly', 1);
END


-- Lesson 25: Discussion Essays
SET @TopicId = 'A4444444-4444-4444-4444-444444444402'
SET @LessonId = 'F4444444-4444-4444-4444-444444444502'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Discussion Essays — Thảo luận hai mặt',
     N'Discussion Essay yêu cầu thảo luận cả hai mặt của một vấn đề và đưa ra quan điểm của bạn. Cấu trúc: Introduction → Body 1 (mặt 1) → Body 2 (mặt 2) → Body 3 hoặc Conclusion (quan điểm cá nhân).',
     N'Body 1: On the one hand, ... Body 2: On the other hand, ... / However, some argue that... Conclusion: In my view, ...',
     N'Cân bằng: dành dung lượng tương đương cho cả hai mặt. Dùng từ vựng thảo luận: proponents argue that, critics contend that, there are those who believe, it is widely held that.',
     N'1. Không đưa ra quan điểm: luôn kết luận với ý kiến của bạn. 2. Lặp từ: không dùng "On the one hand" và "On the other hand" cả hai lần — đa dạng cách diễn đạt.',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'On the one hand, proponents of social media argue that it connects people across the globe. On the other hand, critics contend that it negatively impacts mental health.', N'Một mặt, những người ủng hộ mạng xã hội cho rằng nó kết nối mọi người. Mặt khác, các nhà phê bình cho rằng nó ảnh hưởng tiêu cực đến sức khỏe tinh thần.', N'Cấu trúc thảo luận hai mặt.'),
    (NEWID(), @LessonId, N'It is widely held that economic growth should be prioritized. However, there are those who believe that environmental protection is equally important.', N'Nhiều người cho rằng tăng trưởng kinh tế nên được ưu tiên. Tuy nhiên, có những người tin rằng bảo vệ môi trường cũng quan trọng không kém.', N'Cấu trúc đưa ra hai quan điểm trái chiều.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E4444444-4444-4444-4444-444444444502', @LessonId, 2, N'___ of globalization argue that it has boosted international trade and cultural exchange.', N'Từ dành cho người ủng hộ.', N'Proponents (người ủng hộ) là từ vựng band cao.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444502', N'Proponents', 1);
END


-- Lesson 26: Problem-Solution Essays
SET @TopicId = 'A4444444-4444-4444-4444-444444444402'
SET @LessonId = 'F4444444-4444-4444-4444-444444444503'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Problem-Solution — Vấn đề và giải pháp',
     N'Problem-Solution Essay yêu cầu nêu vấn đề (problem) và đề xuất giải pháp (solution). Có thể xử lý theo cặp: Problem 1 → Solution 1, Problem 2 → Solution 2.',
     N'One major problem is that... A possible solution would be to... Another issue is that... This could be addressed by...',
     N'Sử dụng cấu trúc điều kiện và bị động: This could be solved by implementing stricter regulations. Nên đưa ra giải pháp khả thi và cụ thể (do chính phủ, do cá nhân).',
     N'1. Giải pháp không khớp vấn đề: mỗi giải pháp phải giải quyết trực tiếp vấn đề tương ứng. 2. Giải pháp quá chung chung: cần cụ thể (the government should → the government should implement stricter laws).',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'A major problem is that air pollution in cities has reached dangerous levels. This could be addressed by promoting the use of electric vehicles.', N'Một vấn đề lớn là ô nhiễm không khí ở các thành phố đã đạt mức nguy hiểm. Điều này có thể được giải quyết bằng cách khuyến khích sử dụng xe điện.', N'Cấu trúc Problem → Solution.'),
    (NEWID(), @LessonId, N'Another significant issue is the lack of affordable housing. One feasible solution would be to increase government funding for social housing projects.', N'Một vấn đề quan trọng khác là thiếu nhà ở giá rẻ. Một giải pháp khả thi là tăng ngân sách cho các dự án nhà ở xã hội.', N'Cấu trúc band cao: feasible, increase funding, social housing.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E4444444-4444-4444-4444-444444444503', @LessonId, 2, N'One ___ problem is that traffic congestion has worsened. This could be addressed by ___ (improve) public transportation.', N'Cần từ chỉ mức độ và danh động từ.', N'Significant = đáng kể, by improving = bằng cách cải thiện.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444503', N'significant improving', 1);
END


-- ============================================================
-- LESSONS — IELTS: Speaking
-- ============================================================

-- Lesson 27: Speaking Part 1
SET @TopicId = 'A4444444-4444-4444-4444-444444444403'
SET @LessonId = 'F4444444-4444-4444-4444-444444444601'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Part 1 — Giới thiệu & Phỏng vấn',
     N'Part 1 kéo dài 4-5 phút với các câu hỏi quen thuộc về bản thân (học tập, công việc, sở thích, gia đình). Giám khảo đánh giá khả năng trả lời tự nhiên và mở rộng câu trả lời — không chỉ "yes/no".',
     N'Cấu trúc trả lời: Câu trả lời trực tiếp + giải thích + ví dụ. Không nói quá ngắn (1 câu) cũng không quá dài (5+ câu cho Part 1).',
     N'Dùng 2-3 câu cho mỗi câu hỏi Part 1. Công thức: Answer + Reason + Example. Sử dụng từ nối: actually, to be honest, I guess, you know. Ghi nhớ từ vựng theo chủ đề: study, work, hometown, hobbies.',
     N'1. Trả lời quá ngắn: Yes, I do. → Nên mở rộng. 2. Học thuộc bài nói: nghe không tự nhiên. 3. Thiếu từ nối: câu nói rời rạc.',
     1);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'Do you like reading books? → "Yes, I''m really into reading, especially self-development books. Actually, I find that reading helps me relax and learn new things at the same time."', N'Bạn có thích đọc sách không? → Có, tôi rất thích đọc, đặc biệt là sách phát triển bản thân.', N'Câu trả lời mở rộng: answer + reason + example.'),
    (NEWID(), @LessonId, N'Where are you from? → "I was born and raised in Da Nang, a coastal city in central Vietnam. To be honest, I think it''s one of the most livable cities in the country."', N'Bạn đến từ đâu? → Tôi sinh ra và lớn lên ở Đà Nẵng.', N'Cung cấp thêm thông tin thú vị, thể hiện thái độ.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E4444444-4444-4444-4444-444444444601', @LessonId, 1, N'Answer the question naturally: "What do you usually do in your free time?" Choose the best response:', N'', N'Câu trả lời tốt nhất có: trả lời trực tiếp + mở rộng.', 1);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444601', N'In my free time, I enjoy playing badminton and listening to music. It helps me unwind after a long day at work.', 1);
    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444601', N'I like sports.', 0);
    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444601', N'Playing badminton is good for health and I also like music very much but sometimes I watch movies and go out with friends.', 0);
END


-- Lesson 28: Speaking Part 2
SET @TopicId = 'A4444444-4444-4444-4444-444444444403'
SET @LessonId = 'F4444444-4444-4444-4444-444444444602'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Part 2 — Bài nói dài (Cue Card)',
     N'Part 2 yêu cầu nói 1-2 phút về một chủ đề được ghi trên cue card. Bạn có 1 phút chuẩn bị và ghi chú. Cấu trúc nói: Giới thiệu → Quá khứ/Hiện tại → Chi tiết → Kết luận.',
     N'Cấu trúc: I''d like to talk about... / The person I admire most is... / There are several reasons why... / What stands out most is... / In conclusion, ...',
     N'Tận dụng 1 phút chuẩn bị: ghi 4-5 từ khóa (không viết câu). Mở rộng bằng cách trả lời: When? Where? Why? How? How did you feel? Sử dụng đa dạng thì: Past Simple, Past Continuous, Present Perfect.',
     N'1. Nói quá nhanh → hết sớm. 2. Đọc từ ghi chú → mất eye contact. 3. Không kết luận: luôn kết thúc bằng câu tổng kết cảm xúc (I''ll always remember...).',
     2);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'The person I admire the most is my high school English teacher. There are several reasons why she has had such a lasting impact on me.', N'Người tôi ngưỡng mộ nhất là giáo viên tiếng Anh thời cấp ba. Có nhiều lý do tại sao cô ấy có ảnh hưởng lâu dài đến tôi.', N'Cách mở đầu Part 2 tự nhiên.'),
    (NEWID(), @LessonId, N'What really stands out is how she made every lesson engaging and interactive. She would often use real-life examples to explain complex grammar points.', N'Điều thực sự nổi bật là cách cô ấy làm cho mỗi bài học trở nên hấp dẫn và tương tác.', N'Sử dụng would để diễn tả thói quen trong quá khứ.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E4444444-4444-4444-4444-444444444602', @LessonId, 1, N'Which is the BEST way to start a Part 2 answer about "Describe a memorable holiday"?', N'', N'Mở đầu tự nhiên, giới thiệu chủ đề.', 2);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444602', N'I''d like to talk about a memorable holiday I had three years ago in Da Lat.', 1);
    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444602', N'Today I talk about holiday.', 0);
    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444602', N'Three years ago I went to Da Lat it was very memorable.', 0);
END


-- Lesson 29: Speaking Part 3
SET @TopicId = 'A4444444-4444-4444-4444-444444444403'
SET @LessonId = 'F4444444-4444-4444-4444-444444444603'
IF NOT EXISTS (SELECT 1 FROM GrammarLessons WHERE Id = @LessonId)
BEGIN
    INSERT INTO GrammarLessons (Id, TopicId, Title, Theory, Formula, Tips, CommonMistakes, Difficulty) VALUES
    (@LessonId, @TopicId, N'Part 3 — Thảo luận (Discussion)',
     N'Part 3 (4-5 phút) là cuộc thảo luận sâu hơn về chủ đề Part 2. Giám khảo muốn nghe phân tích, so sánh, dự đoán và đánh giá. Đây là cơ hội thể hiện tư duy phản biện và từ vựng band cao.',
     N'Cấu trúc mở rộng: Quan điểm + Giải thích + Ví dụ + Kết luận. Sử dụng câu phức, câu điều kiện và đảo ngữ.',
     N'Dùng: Generally speaking..., It depends on..., From a broader perspective..., In the long term..., This raises the question of... Phân tích nhiều khía cạnh: cá nhân → xã hội → toàn cầu.',
     N'1. Trả lời quá ngắn: cần mở rộng ít nhất 3-4 câu. 2. Lặp từ vựng: dùng từ đồng nghĩa. 3. Không đưa ra ý kiến: Part 3 yêu cầu quan điểm cá nhân.',
     3);

    INSERT INTO GrammarExamples (Id, LessonId, EnglishSentence, VietnameseMeaning, Explanation) VALUES
    (NEWID(), @LessonId, N'Generally speaking, I believe that technology has both positive and negative effects on young people. On the positive side, it provides access to unlimited educational resources. However, it can also be addictive and reduce face-to-face interaction.', N'Nhìn chung, tôi tin rằng công nghệ có cả tác động tích cực và tiêu cực đối với giới trẻ.', N'Cấu trúc Part 3: quan điểm + phân tích hai mặt.'),
    (NEWID(), @LessonId, N'In the long term, I believe that artificial intelligence will transform the job market significantly. This raises the question of whether people need to acquire new skills to stay employable.', N'Về lâu dài, tôi tin rằng trí tuệ nhân tạo sẽ biến đổi thị trường việc làm đáng kể.', N'Dự đoán tương lai + đặt câu hỏi — kỹ năng band cao.');

    INSERT INTO GrammarExercises (Id, LessonId, [Type], Question, Hint, Explanation, Difficulty) VALUES
    ('E4444444-4444-4444-4444-444444444603', @LessonId, 1, N'Which is the best way to answer: "Do you think people will travel more in the future?"', N'', N'Cần dự đoán và giải thích.', 3);

    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444603', N'I believe people will travel more in the future, mainly because air travel is becoming more affordable. In fact, I think budget airlines will make international travel accessible to a much larger population.', 1);
    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444603', N'Yes, I think so. People like traveling. Traveling is good. Maybe more people will travel.', 0);
    INSERT INTO GrammarAnswers (Id, ExerciseId, Answer, IsCorrect) VALUES
    (NEWID(), 'E4444444-4444-4444-4444-444444444603', N'In the future, traveling will become more popular because many people want to visit foreign countries for their vacation and relaxation.', 0);
END


PRINT N'Grammar seed data inserted successfully!';

