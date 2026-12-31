// "her|her|her#you|you": race lines in the chosen characters' voices.
const split = (s: string) => s.split(/[|#]/);
export const DUO = {
  START: split('Go! Go! Win me!|Swim like our life depends on it!|I believe in you. Mostly.#Here we go. For the family!|Out of my way, future dad coming through!'),
  OVERTAKE: split('Yes! Leave him behind!|That’s my champion!|Oh, that was smooth.#See you never!|I’m built for this!'),
  OVERTAKEN: split('Excuse me, he just passed you!|Are you letting that slide?|No no no, get him back!#Hey! That was my lane!|Okay, now it’s personal.'),
  LEADING: split('You’re first! Don’t you dare look back!|Stay right there!|I can’t believe it, you’re winning!#I’m number one!|Nobody touch me, I’m winning!'),
  FALLING: split('Hey! Wake up!|This is our future you’re sightseeing with!|Please swim. Please.#I need a minute.|Why is everyone so fast?'),
  FOURTH: split('So close! Push!|Three of them ahead. Go get them!|One good boost, that’s all you need!#I can see them!|I did not come this far to get fourth.'),
  ATP: split('Good boy, eat your energy!|Boost! Now fly!|Yes, grab more of those!#Oh, that’s the good stuff!|Power!'),
  MISSED: split('You missed it!|It was right there!|Do I have to get it for you?#I meant to do that.|My bad!'),
  CURRENT: split('Hold on tight!|Watch that current!|Ride it, ride it!#Whoa!|Who turned on the washing machine?'),
  NEAR_MISS: split('Careful with yourself!|Watch the wall!|I need you in one piece!#Ow!|That hurt my everything.'),
  BACTERIA: split('Ew! Don’t touch that!|Germs! Dodge them!|Go around, not through!#That was disgusting.|I need a shower!'),
  FINAL: split('Final stretch! Everything you’ve got!|This is it, for our baby!|Don’t stop now!#All or nothing!|For love!'),
  NEAR_EGG: split('The egg is right there!|Come on, come on, come on!|Knock and go in!#I see her!|Almost there!'),
  PHOTO: split('It’s neck and neck!|Beat him! Beat him!|I can’t watch!#Not today!|He is not taking my spot!'),
  AMBIENT: split('I’m watching you, hotshot.|Win this and I’ll cook for you.|I already picked a name.#Is it warm in here?|Tell my story if I don’t make it.'),
  DUEL: split('He’s beside you! Hit him!|Don’t let him bully you!|Show him who’s the father!#Back off, buddy!|This egg is taken!'),
};
export type Category = keyof typeof DUO;
