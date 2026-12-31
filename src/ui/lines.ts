const split = (s: string) => s.split('|');
/** Race voice library, grouped by what is happening. */
export const LINES = {
  START: split('And they’re off!|Swim like rent is due!|This is not a drill!|Two hundred million idiots, one egg!|Go, go, go!|Nobody be weird about this!|May the least confused swimmer win!'),
  OVERTAKE: split('Oh, look at him!|That was clean!|Bro just sent it!|Excuse you!|He passed a whole postcode!|Who let him cook?|Zoom zoom, little man!|That guy’s gonna need therapy.'),
  OVERTAKEN: split('He got you!|You just got cooked.|Haha, bye!|That was personal.|He didn’t even hesitate.|Are you letting that slide?|Passed like a slow bus.|He waved at you. I saw it.'),
  LEADING: split('He’s in first!|The chosen one!|Don’t get comfortable.|Main character behaviour.|Everybody hates you right now.|Is this legal?|Look back. Actually, don’t.'),
  FALLING: split('Bro, wake up!|Are you sightseeing?|The egg is not coming to you.|You’re selling!|My grandma swims faster, and she’s a cell too.|We’re finished.|Is your tail on strike?|Did you stop for lunch?'),
  FOURTH: split('So close to the podium!|Three clowns ahead of you. Fix it.|Top five and sweating!|Nobody remembers number four.|I can smell the egg from here!|One good boost, that’s all!|Don’t fumble now!'),
  ATP: split('Boost!|He got the juice!|Mitochondria have entered the chat!|Oh, he’s caffeinated!|That snack changed everything.|Powerhouse of the cell, baby!|Now he’s cooking!|I want what he’s having.'),
  MISSED: split('You missed it!|It was right there!|Do you have eyes? Wait. You don’t.|Free energy, and you said no thanks.|That ATP had a family.|Butterfingers! No fingers!|Painful. Truly painful.'),
  CURRENT: split('Whoa, the floor is moving!|Surf’s up!|Who turned on the washing machine?|Hold on to your flagellum!|This current has no manners.|Ride it like you stole it!|I did not consent to this breeze.'),
  NEAR_MISS: split('Watch the wall!|Traffic violation!|Ow, my membrane!|Who taught you to swim?|Sorry! Not sorry!|That’s coming out of your insurance.|Easy, bumper cars!'),
  FINAL: split('Final stretch!|Everything you’ve done led to this.|No pressure. All the pressure.|Lock in!|This is where legends get made.|I’m too nervous to watch.|Empty the tank!'),
  NEAR_EGG: split('The egg is right there!|She’s huge in person!|Knock politely!|Do not throw!|I can see my future from here!|Somebody hold my tail.|Seconds away!'),
  PHOTO: split('Neck and neck! Do we have necks?|It’s a photo finish!|One of you is about to cry.|Lean into it!|This is closer than my last divorce.|I can’t breathe!|Nose first! Find a nose!'),
  BACTERIA: split('Germ on the road!|Somebody wash this place!|That one is contagious!|Ew, ew, ew!|You hugged the nasty one!|Somebody call a doctor!|That bacteria had no manners!|Antibiotics, please!'),
  AMBIENT: split('You’re listening to Womb F M.|I took a wrong turn at the cervix.|Is it warm in here or is it me?|My momma said I’d be somebody. Literally.|Has anyone seen my other half?|I have no brain and I’m still stressed.|Traffic is terrible today.|Does this tail make me look fast?|I was told there would be snacks.|Twenty three chromosomes and nowhere to put them.|I’m just here for the exercise.|If I win, I’m naming myself Gerald.|Stop touching me, Kevin.|I peaked in the epididymis.|Somebody’s crying back here.|Try Mito Max. Side effects include winning.|This tunnel needs better signage.|I could have been a skin cell. Easy life.|Are we there yet?|Left! No, your other left!|I practised for seventy days for this.|Sir, this is a fallopian tube.|I’m not lost, I’m exploring.|Whoever wins, call me.|I’ve got a bad feeling about this.|Police report: one sperm doing ninety in a sixty.|Lovely folds. Very spacious.|I left the stove on.|Group project energy. Nobody’s helping.|Tell my story.'),
};
export type Category = keyof typeof LINES;
