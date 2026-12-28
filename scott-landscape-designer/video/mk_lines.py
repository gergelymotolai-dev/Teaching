"""mk_lines.py: the final script -> lines.json and book.json"""
import json, os
V=os.path.join(os.path.dirname(os.path.abspath(__file__)),'work',''); os.makedirs(V,exist_ok=True)
BOOK=[('intro',0,'Eight yards'),('start',1,'Start a project'),('lot',2,'The lot'),('house',3,'The house'),('yard',4,'The yard'),('change',5,'Make it your own'),('check',6,'Check it'),('show',7,'Show it and save it'),('seven',8,'The other seven yards'),('end',9,'Your turn')]
L=[
('intro','01',"Here are eight finished yards. | You can make every one of them yourself, in Verdant Studio."),
('intro','02',"Each one starts as {1}an empty lot. | You choose the house and the gardens, | and the program draws the plan."),
('intro','02b',"You'll build {1}yard 1, step by step. | Then you'll see how the {2}others were made."),
('start','03',"Double-click the program file. | It opens in your web browser. | If a welcome card opens, click {1}Skip tutorial. | Then click {2}New, at the top right."),
('start','04',"Choose {1}Professional project. | It works for any lot and any house, your own yard {2}included."),
('start','05',"Type the {1}project name. | Under {2}Client, type who it's for. | Under {3}Designer, type your own name."),
('lot','06',"Click {1}Next, and pick the {2}shape most like your lot. | The plan {3}changes as you choose. | For yard 1, pick {4}Rectangle."),
('lot','07',"Then type its {1}width and its {2}depth, in feet."),
('lot','08',"Below that, choose {1}where the street is, | and which way is {2}north. | North tells the program where the sun is."),
('house','09',"{1}Next comes the house. | Pick its {2}shape. | Then its {3}size, | the {4}roof, | and the {5}garage."),
('house','10',"The program draws the {1}driveway and the {2}front walk for you."),
('yard','11',"The last step is the {1}yard. | Pick one or more of the five {2}starter layouts. | Yard 1 uses {3}all five."),
('yard','12',"Front yard {1}adds planting beds, shrubs and a tree."),
('yard','13',"Patio garden {1}adds a place to cook, eat and sit."),
('yard','14',"Kitchen garden {1}adds raised beds for vegetables."),
('yard','15',"Pollinator garden {1}adds flowers for bees and butterflies."),
('yard','16',"Privacy planting {1}adds evergreens, | so the neighbors can't see in."),
('yard','17',"Next, pick the plants. | {1}Native plants feed bees, butterflies and birds. | {2}Easy care plants need little water or pruning. | Yard 1 uses {3}Classic, | with something in bloom from spring to fall."),
('yard','18',"When you like what you see, click {1}Create project."),
('change','19',"Everything on the plan can still be changed. | {1}Turn the mouse wheel to look closer. | The {2}Fit button shows the whole yard again."),
('change','20',"Click a {1}plant, and the panel on the {2}right | shows its name, its mature size and the sun it needs."),
('change','21',"To use another plant, choose it from the {1}Plant list, right below."),
('change','22',"{1}Drag a plant to move it. | Click its {2}bed, and drag a {3}white dot to change the shape."),
('change','23',"To add a tree, {1}search for it in the library on the left, | {2}click it, then click the {3}plan, | just behind the garage."),
('change','24',"Every click plants {1}another one. | Press {2}Escape to stop. | To remove a plant, click it and press {3}Delete. | The {4}Undo arrow takes back any step."),
('change','25',"Walls and patios are under {1}Build, | furniture is under {2}Outdoor, | and vegetable beds are under {3}Garden."),
('change','26',"If you left out a layout, open the {1}Arrange menu, | and choose {2}Starter layout. | {3}Make sure the one you want is checked, | and click {4}Add to plan. | If nothing is missing, press {5}Escape."),
('check','27',"Before you share your plan, open the {1}Check tab, | and click {2}Check my design."),
('check','28',"The new {1}tree is too close to the garage. | Keep trees at least {2}15 feet away."),
('check','29',"Click {1}Show, and {2}drag the tree farther away."),
('check','30',"Open the {1}Check tab again. | {2}No problems found."),
('check','31',"The {1}Schedule tab lists and counts every plant. | The {2}Cost tab adds up an estimate, | with prices you can change."),
('show','32',"Open the {1}View menu, and choose {2}Before and after. | Drag the {3}line to see what changes."),
('show','33',"Click {1}Close. Open the {2}View menu again, | and choose {3}Plant tags. | Now {4}every plant shows its key from the schedule."),
('show','34',"For the sheet you print or turn in, | click {1}Export plan, and then {2}PDF."),
('show','35',"It's 11 by 17 inches, drawn to scale, | with the {1}plant schedule and your name."),
('show','36',"Press {1}Escape to close this window, | then click {2}Save, to keep the design as a file | you can {3}open again."),
('seven','37',"The other seven use the same four steps. | For each one, click {1}New and {2}Professional project. | Then {3}pause the video, | and copy the {4}settings you see."),
('seven','38',"Yard 2 has {1}north to the left, | and a {2}fence around the back yard."),
('seven','39',"Yard 3 is {1}55 by 100 feet, | with a {2}smaller house and a {3}one-car garage."),
('seven','40',"A layout that doesn't fit is left out, | and a {1}note tells you why."),
('seven','41',"Yard 4 is an {1}L-shaped house on a {2}corner lot."),
('seven','42',"Yard 5 is a {1}U-shaped house on a {2}cul-de-sac."),
('seven','43',"Yard 6 is {1}half an acre. | The house is {2}shaped like an H, | and the {3}garage is at the back."),
('seven','44',"Yard 7 has the {1}street at the top, and a {2}T-shaped house."),
('seven','45',"Yard 8 has {1}no garage, | and the house is {2}turned 15 degrees."),
('end','46',"If you get stuck, open the {1}Help menu, | and choose {2}Tutorial. | {3}Now it's your turn."),
]
# a longer pause at a caption break, in seconds: time for the screen
GAPS={'09':{2:0.35,3:0.6,4:0.8},'25':{1:0.9,2:0.5},'26':{2:1.0,4:0.3},'37':{2:0.7},'46':{2:0.7}}
json.dump({'voice':'af_heart','speed':0.88,'speak':{},'ph':{'jˈuːs ðə':'jˈuːz ðə','jˈuːsᵻz':'jˈuːzᵻz','klˈɪk klˈoʊs':'klˈɪk klˈoʊz'},'lines':[dict({'id':i,'ch':c,'text':t},**({'gaps':GAPS[i]} if i in GAPS else {})) for c,i,t in L]},open(V+'lines.json','w'),indent=0)
json.dump([{'ch':c,'no':n,'title':t} for c,n,t in BOOK],open(V+'book.json','w'))
print(len(L),'lines',sum(len(t.split()) for _,_,t in L),'words')
