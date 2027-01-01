// now.js - the "Do now" tab: what can be done today, with a picture for each step.
// Change it as parts arrive. The browser remembers ticked steps by id, and the
// drawings are in lesson-art.js.

const NOW_STEPS = [
  ['bag', 'Check your parts', '10 minutes', `
    <p>Take everything out of the Adafruit bag and match it to these pictures. <b>Leave the small parts in their labeled bags.</b></p>
    ${art('nowBag')}
    <p><b>Now look at the XIAO.</b> Don't solder or push anything into it.</p>
    ${art('nowXiao')}`],
  ['light', 'See if the XIAO turns on', '10 minutes', `
    <p>You need the Adafruit USB cable and a normal USB phone charger.</p>
    ${art('nowLight')}
    <p><b>No light?</b> Don't send it back yet. Try another charger, then tell me. A light is a good sign, but the full test still needs a computer.</p>`],
  ['laptop', 'Test the XIAO with a laptop', '15 minutes', `
    <p><b>Nothing to install.</b> You need the laptop, the Adafruit USB cable, and the XIAO <b>by itself</b>: not in the breadboard, with no battery and no wires. The cable's other end is the older, wide USB plug. If the laptop has only small USB-C sockets, use a USB-C to USB-C cable that carries data.</p>
    ${art('nowLaptop')}
    <p><a class="download" href="watch-code/downloads/xiao-board-test-2.uf2" download>Download the test file</a></p>
    <h3>See the full results</h3>
    <p>Open this page on the laptop in <b>Chrome or Edge</b>, with the XIAO still plugged in. Press the button, wait 10 seconds, pick <b>XIAO nRF52840 Sense</b> in the list, then press Connect.</p>
    <p><button type="button" id="readTest">Read the test results</button></p>
    <p id="testSays" role="status"></p>
    <pre id="testText" hidden></pre>
    <ul>
      <li><b>Windows shows an error while copying?</b> "The wrong diskette is in the drive" and "A device which does not exist" are both harmless. The XIAO restarts before Windows expects it. Press Cancel and look at the light.</li>
      <li><b>No drive?</b> Press Reset twice again, a little faster. Still nothing? Try another cable, because some only charge.</li>
      <li><b>Leave it on for 10 minutes.</b> Slightly warm is fine. If it's too hot to keep a finger on, unplug it and tell me.</li>
      <li><b>Finished?</b> Just unplug it. The test stays on the XIAO.</li>
    </ul>`],
  ['screen', 'Connect the screen', '30 minutes', `
    <p><b>No soldering.</b> Do this once the XIAO has passed its test and its two rows of pins are attached. Go one picture at a time.</p>
    <p><b>Get these ready:</b></p>
    <ul>
      <li>The XIAO, the breadboard and the USB cable</li>
      <li>Four jumper wires with a pin on both ends. Black and red are easiest to follow, but any color works. Two of them are only for the meter.</li>
      <li>The screen, and <b>one cable from the silver bag</b> (white plug on one end, 4 metal pins on the other)</li>
      <li>The multimeter</li>
    </ul>
    <p><b>About the back of your breadboard:</b> leave the yellow paper on. Under it is sticky tape. The loose silver plate is an extra base you can stick it to, but you don't need it. Keep the plate away from the XIAO and wires, because it's metal.</p>
    <p class="warning"><b>Keep USB unplugged whenever you add or move a wire.</b> Leave the battery and the GPS out of this.</p>
    <h3>Check the letters first</h3>
    <p>Look for tiny letters beside the socket on the screen. <b>GND</b> should line up with black, <b>VCC</b> with red, <b>SDA</b> with white and <b>SCL</b> with yellow. If they don't, or your cable has other colors, stop and send me a photo.</p>
    <h3>For the meter tests, pictures E and F</h3>
    <p>The meter's tips are too thick for the holes. Push one spare jumper wire into the + line and one into the &#8722; line, then touch the tips to their loose metal ends. <b>Don't let the two loose ends touch each other.</b> Take both wires out afterward.</p>
    <ul>
      <li><b>E beeps and doesn't stop?</b> Don't plug in. Check the black wire is in row 2 and the red one in row 3.</li>
      <li><b>F isn't between 3.1 and 3.5?</b> Unplug it and tell me the number. If it's about 5, the red wire is in row 1.</li>
    </ul>
    <h3>Now build it, one picture at a time</h3>
    ${art('nowScreen')}
    <h3>Ask the XIAO if it sees the screen</h3>
    <p>With USB plugged in, press this in <b>Chrome or Edge</b> on the laptop. It uses the test that is already on the XIAO.</p>
    <p><button type="button" id="readScreen">Check the screen</button></p>
    <p id="screenSays" role="status"></p>
    <ul>
      <li><b>Screen stays dark?</b> Unplug USB, push all six wires in firmly, and check white is in a5 and yellow in a6.</li>
      <li><b>Anything hot, or a strange smell?</b> Unplug USB right away and tell me.</li>
      <li><b>It lights up?</b> Leave it all connected. The other parts join it later.</li>
    </ul>`],
  ['twobuttons', 'Connect the two pushers', '15 minutes', `
    <p><b>No soldering.</b> Do this after the screen lights up. The screen and its wires stay where they are.</p>
    <p>They stand in for the watch's <b>top pusher</b> (marks a shot) and <b>bottom pusher</b> (next page). The real crown only sets the time, so it has no button here.</p>
    <p>You need the <b>two push buttons</b> and <b>four jumper wires</b> with a pin on both ends. Any color works.</p>
    <p class="warning"><b>Unplug USB first.</b> Plug it back in only after picture G.</p>
    ${art('nowButtons')}
    <h3>Test them</h3>
    <p>Plug in USB and wait 10 seconds. The screen should light up again. Then press this in <b>Chrome or Edge</b>, pick the XIAO, press Connect, and <b>press both of your buttons</b>. It listens for 20 seconds.</p>
    <p><button type="button" id="readButtons">Check the buttons</button></p>
    <p id="buttonsSay" role="status"></p>
    <ul>
      <li><b>Button won't sit flat?</b> Its legs should cross the middle gap, two on each side. If they don't line up, turn it a quarter turn. Straighten any bent leg gently.</li>
      <li><b>One isn't seen?</b> Unplug USB. For the top one, check a20, a2 and j22. For the bottom one, check a28, a3 and j30.</li>
      <li><b>The wrong one is named?</b> The wires in a2 and a3 are swapped.</li>
    </ul>`],
  ['condor', 'Load the golf software', '15 minutes', `
    <p>Do this after both buttons work. It replaces the test on the XIAO with <b>the real watch software</b>. You can always load the test again.</p>
    <p><a class="download" href="watch-code/downloads/xiao-condor-golf-4.uf2" download>Download the golf software</a></p>
    <ol>
      <li>Keep all your wires in. Plug in USB.</li>
      <li>Press the XIAO's <b>Reset</b> button twice, quickly. The <b>XIAO-SENSE</b> drive appears.</li>
      <li>Drag <b>xiao-condor-golf-4</b> onto it. It is bigger than the test, so give it up to a minute.</li>
      <li>If Windows shows an error at the end, press Cancel. That's normal.</li>
    </ol>
    <h3>What you should see</h3>
    ${art('nowCondor')}
    <p>The XIAO's own light stays off now. That's normal: the golf software doesn't use it.</p>
    <h3>Check the parts</h3>
    <p>Press this in <b>Chrome or Edge</b>, pick the XIAO and press Connect.</p>
    <p><button type="button" id="readCondor">Check the watch</button></p>
    <p id="condorSays" role="status"></p>
    <ul>
      <li><b>Every dot is still lit?</b> The old test is still on it. Do steps 2 and 3 again.</li>
      <li><b>Screen is dark?</b> Press the bottom pusher. It turns itself off to save power.</li>
      <li><b>Still dark?</b> Use the button above, then tell me what it says.</li>
    </ul>`],
  ['meter', 'Learn the multimeter', '15 minutes', `
    <p>You need the multimeter and any AA or AAA battery. The drawings match your meter, the red <b>AstroAI AM33B</b>. Peel the clear film off its screen first.</p>
    ${art('nowMeter')}
    <ul>
      <li><b>Number stuck?</b> You may have pressed HOLD, the left yellow button. Press it again.</li>
      <li><b>Too dark to read?</b> The right yellow button is the light.</li>
      <li><b>Screen went blank?</b> It switches itself off to save its battery. Turn the dial to OFF, then back.</li>
      <li><b>Finished with the meter?</b> Turn the dial to OFF.</li>
    </ul>
    <p class="warning"><b>Never put the tips in a wall socket.</b> Don't test the 500 mAh battery yet either.</p>`],
  ['button', 'Test a button', '5 minutes', `
    <p>You are checking that a button works. Pressing it should connect its legs, and the meter beeps when they are connected. You need the meter, with its leads still plugged in, and one button.</p>
    ${art('nowButton')}
    <ul>
      <li><b>Quiet, then a beep when you push?</b> The button works. Put it back in its bag.</li>
      <li><b>Beeps all the time?</b> Your two legs are on the same side, and those are always joined. Use opposite corners.</li>
      <li><b>Never beeps?</b> Touch the tips together. If that beeps, press the tips firmly on bare metal and try again, or try another button.</li>
    </ul>`],
  ['solder', 'Practice soldering', '30 minutes', `
    <p><b>What you're doing:</b> joining two wires with melted metal, called solder. When it cools, the wires are stuck together and electricity can pass between them.</p>
    <p><b>What is a joint?</b> It isn't a part, and you don't buy it. A joint is one spot where you melted solder to stick two pieces of metal together. One spot is one joint.</p>
    <p><b>Why practice?</b> Later you'll solder the real parts: the GPS board's sockets, the vibration motor's thin wires and the battery's plug cable. A bad joint there can stop the watch working. A spare resistor costs about 3 cents, so it's fine to ruin some.</p>
    <p><b>What are the resistors for?</b> In the desk version, two of them limit the current that switches the motor on. Here they do nothing. They are just handy bits of wire, and the ones you practice on don't go in the watch.</p>
    <p class="warning"><b>The iron's metal end is hot enough to burn you badly.</b> Hold only the grip, keep it away from anything that burns, and never leave it on by itself.</p>
    <h3>What each thing is for</h3>
    ${art('nowSolderKit')}
    <h3>1. Get ready, with the iron unplugged</h3>
    ${art('nowSolderReady')}
    <h3>2. Heat the iron</h3>
    ${art('nowSolderHeat')}
    <h3>3. Join the wires</h3>
    <p>The iron heats the <b>wires</b>, and the hot wires melt the solder. That is why you touch the solder to the wires and not to the iron.</p>
    ${art('nowSolderJoin')}
    <h3>4. Do more, then finish</h3>
    <ul>
      <li><b>Do 5 joints (5 soldered spots).</b> Twist and tape down two new resistors for each one. That uses 10 of your 25, and the desk version needs only 2.</li>
      <li><b>Wipe the tip</b> on the damp towel before each joint.</li>
      <li><b>Test them:</b> wait a minute until they are cool, then tug gently. They shouldn't slide or come apart. Send me a photo and I'll check them.</li>
      <li><b>Solder won't stick?</b> The wires are too cold. Hold the iron on them a little longer before you add solder.</li>
      <li><b>Burned yourself?</b> Hold it under cool running water for 20 minutes. Get medical help if it is large, blistered or on your face.</li>
    </ul>
    ${art('nowSolderEnd')}
    <h3>What comes next, in the real build</h3>
    <p><b>Your practice pair connects to nothing.</b> Send me the photo, then throw it away. What you keep is the skill. Don't do these yet: the <a href="#l-solder">Build lesson</a> says when.</p>
    ${art('nowSolderNext')}
    <h3>What parts does each job need?</h3>
    <ul>
      <li><b>Buzz circuit:</b> the XIAO, breadboard, 2 resistors, 1 transistor, 1 diode, 1 motor and 4 jumper wires. Three stay whole and one is cut in half. <b>You have all of these.</b></li>
      <li><b>GPS:</b> the GPS board, its two black socket strips and its antenna, which come together, plus 4 whole jumper wires. <b>You have all of these.</b></li>
      <li><b>Battery:</b> the XIAO, the 500 mAh battery and the plug cable. <b>You have these, but they go on last.</b></li>
      <li><b>Tools for all three:</b> the iron, its metal stand, solder, tape, safety glasses, and something to cut and strip wire. A wire stripper is easiest and isn't on your parts list. Scissors can work if you nick only the plastic.</li>
    </ul>
    <h3>How many will there be?</h3>
    <p><b>Desk version: 18 spots to solder, and 2 resistors.</b></p>
    <ul>
      <li>14 spots for the GPS sockets</li>
      <li>2 for the motor's wires</li>
      <li>2 for the battery cable</li>
      <li>The 2 resistors push into the breadboard, with no solder</li>
    </ul>
    <p><b>Finished watch: about 8 spots to solder on the ring board, and no loose resistors.</b></p>
    <ul>
      <li>2 for the battery, 2 for the motor and 4 for the charging wires</li>
      <li>Maybe 14 more, very small, if we choose the OLED screen</li>
      <li>The factory puts tiny resistors on the board for you</li>
    </ul>
    <p>If your XIAO's pins came loose in a bag, the desk version has 14 more. The watch numbers are a plan and can change.</p>`],
  ['buzzer', 'Solder and connect the buzzer', '1 hour', `
    <p>The buzzer is a tiny motor that shakes, so you can feel when a shot is saved. You'll solder <b>2 spots</b>. Everything else pushes into the breadboard.</p>
    <p><b>Before you start:</b> do <a href="#n-solder">Practice soldering</a> first, and finish the two outdoor tests, so nothing on the board changes before them.</p>
    <p class="warning"><b>Unplug USB and keep it unplugged</b> until the list under picture K is done.</p>
    <h3>Part 1. Lay out the parts and label them</h3>
    <p>You also need the iron and its stand, solder, tape, a pen, something to cut wire, your wood board, safety glasses and the meter.</p>
    ${art('buzzParts')}
    <h3>Part 2. Give the motor longer wires</h3>
    <p>Its own wires are too thin to push into the breadboard, so you add half a jumper wire to each. Work on the wood board, <b>away from the breadboard</b>. Glasses on, window open, and heat the iron the way you practiced.</p>
    ${art('buzzSolder')}
    <h3>Part 3. Put it on the breadboard</h3>
    <p>Each picture adds <b>one thing</b>, shown in full color. Red circles are the holes to use. A hole's name is its column letter, then its row number, so <b>a45</b> is column a, row 45.</p>
    <p class="note">Columns f to j are drawn narrow here, because nothing goes in them. Each yellow label names the circled or dotted hole it touches.</p>
    ${art('buzzBoard')}
    <h3>Part 4. Check every hole before you plug in</h3>
    <div class="tableWrap"><table><thead><tr><th>Part</th><th>One end</th><th>Other end</th><th>Look for</th></tr></thead><tbody>
      <tr><td>Black wire</td><td><b>a45</b></td><td><b>&#8722;</b> line, right side</td><td></td></tr>
      <tr><td>Red wire</td><td><b>a52</b></td><td><b>+</b> line, right side</td><td></td></tr>
      <tr><td>Green wire</td><td><b>a38</b></td><td><b>a4</b></td><td>Beside D3 on the XIAO</td></tr>
      <tr><td>Transistor</td><td colspan="2"><b>e45, e46, e47</b></td><td>Flat side faces column a</td></tr>
      <tr><td>First resistor</td><td><b>b42</b></td><td><b>b46</b></td><td></td></tr>
      <tr><td>Second resistor</td><td><b>c38</b></td><td><b>c42</b></td><td></td></tr>
      <tr><td>Diode</td><td><b>d47</b></td><td><b>d52</b></td><td>Stripe at d52</td></tr>
      <tr><td>Motor, blue</td><td><b>c47</b></td><td></td><td></td></tr>
      <tr><td>Motor, red</td><td><b>c52</b></td><td></td><td></td></tr>
    </tbody></table></div>
    <ol>
      <li>Make sure no bare legs touch each other, especially around row 47.</li>
      <li>Set the meter to beep (<b>&#8226;)))</b>). Touch one probe to the + line and one to the &#8722; line. <b>It must not keep beeping.</b> If it does, don't plug in.</li>
      <li><b>Send me a photo from straight above</b>, and one of the transistor from the left side. Wait for my OK.</li>
    </ol>
    <h3>Part 5. Make it buzz</h3>
    <p>Plug in USB. The motor should stay <b>still</b> at first. Then set a short timer. This works with the golf software you already have:</p>
    <ol>
      <li>Press the <b>top</b> button 3 times quickly. The screen says EVERYDAY MODE.</li>
      <li>Press the <b>bottom</b> button until you see <b>TIMER</b>.</li>
      <li><b>Hold</b> the top button. It says <b>SET MIN</b> and shows 5:00.</li>
      <li><b>Hold</b> the bottom button. It changes to 0:00.</li>
      <li>Press the <b>bottom</b> button once. It says <b>SET SEC</b>.</li>
      <li>Press the <b>top</b> button 5 times. It shows 0:05.</li>
      <li>Press the <b>bottom</b> button once. It says <b>TIMER</b> again.</li>
      <li>Press the <b>top</b> button to start, and rest a finger on the motor. <b>After 5 seconds it should buzz for 1 second.</b></li>
    </ol>
    <h3>If something's wrong</h3>
    <ul>
      <li><b>Anything hot, or a strange smell?</b> Unplug USB right away. Check the diode's stripe is at d52.</li>
      <li><b>The screen goes dark when it should buzz?</b> Unplug USB, then check the diode and the transistor.</li>
      <li><b>It buzzes all the time?</b> Unplug USB. The transistor is probably backwards, or the green wire isn't in a4.</li>
      <li><b>TIME IS UP shows but nothing buzzes?</b> Unplug USB, push every part in firmly, and check the list again. Then repeat the meter test in picture 9 on the motor's two pins, out of the board.</li>
    </ul>`],
  ['miyota', 'Look over the Miyota', '10 minutes', `
    <p><b>What it is:</b> the small motor and gears that turn the watch's hands. It's the one desk part that goes in the finished watch. These are photos of your own.</p>
    ${art('miyotaSides')}
    <ul>
      <li><b>Hold it by the edges,</b> over a box or tray. Work clean, and keep it away from magnets, including the back of your iPhone.</li>
      <li><b>The thin loose rod is the stem.</b> The crown screws onto it, and it sets the time. Leave it in the bag for now.</li>
      <li><b>Don't pry out the coin cell,</b> and don't push the stem in yet.</li>
      <li><b>Can't hear it tick?</b> That doesn't mean it's broken. Ask a watch repair shop to test it before your eBay return date.</li>
    </ul>
    <p class="warning"><b>Keep coin cells away from children and pets.</b> If one is swallowed, get emergency help right away.</p>
    <p><b>What happens to it later:</b> the <a href="#s-miyota">Miyota steps</a> show each part of the build with these photos.</p>`],
  ['six', 'Load golf software version 6', '10 minutes', `
    <p>It adds the slope page. Everything else should work as before. <b>It hasn't run on a real board yet,</b> so check it here before you take it outside.</p>
    <p><a class="download" href="watch-code/downloads/xiao-condor-golf-6.uf2" download>Download version 6</a></p>
    <ol>
      <li>Plug in USB. Press the XIAO's <b>Reset</b> button twice, quickly. The <b>XIAO-SENSE</b> drive appears.</li>
      <li>Drag <b>xiao-condor-golf-6</b> onto it. It's about twice as big as version 4, so give it up to two minutes.</li>
      <li>If Windows shows an error at the end, press Cancel. That's normal.</li>
      <li><b>Check it:</b> the screen lights up, both buttons work, and a 5 second timer buzzes (<a href="#n-buzzer">part 5 of the buzzer step</a>).</li>
    </ol>
    <p><b>Something doesn't work?</b> Load <a href="watch-code/downloads/xiao-condor-golf-4.uf2" download>version 4</a> again the same way, and tell me what happened.</p>
    <h3 id="n-slope">Using slope, once you're at a course</h3>
    <ol>
      <li>Wait for the watch to find your hole.</li>
      <li>Press the bottom button until you see <b>SLOPE OFF</b>. It's the last page, after the battery.</li>
      <li><b>Hold the top button</b> until you see SLOPE ON.</li>
      <li>There's now a <b>PLAYS LIKE</b> page right after CENTER. It adds 1 yard for every 3 feet up, and takes 1 off for every 3 feet down.</li>
    </ol>
    <p>It's off every time the watch starts, because golf's rules don't allow slope in a round unless a local rule does. It works at 299 of the 302 courses on your desk board. Away from a course it only says SLOPE OFF.</p>`],
  ['battery', 'Solder the battery cable', '45 minutes', `
    <p><b>Do this once version 6 works.</b> The cable is soldered to the back of the XIAO, so the XIAO comes out of the breadboard for it, then goes back in the same holes.</p>
    <p class="warning"><b>Never let the battery's two wires touch, and never solder with the battery plugged in.</b> Don't use it if it's puffy, dented or warm.</p>
    ${art('battery')}
    <ol>
      <li><b>Check + and &#8722; first.</b> Follow step 1 and 2 of <a href="#l-battery">the battery lesson</a>. If the meter shows a minus sign, stop and tell me.</li>
      <li><b>Unplug the battery and USB.</b> Take a photo of the breadboard, then lift the XIAO straight up, a little on each side at a time.</li>
      <li>Solder the cable's <b>red</b> wire to <b>BAT+</b> and <b>black</b> to <b>BAT&#8722;</b>, on the back.</li>
      <li><b>Send me a photo of both joints</b> before you plug the battery in.</li>
      <li>Put the XIAO back, in the same holes. Plug in USB first and check that everything still works. Then plug in the battery.</li>
    </ol>
    <p>There's no on/off switch, so unplug the battery when you aren't using it. Stay nearby while it charges.</p>`],
  ['film', 'Print the film and test the screen in the sun', '20 minutes, on a sunny day', `
    <p><b>What you're finding out:</b> can you read the hidden screen through a dark dial in full sun? <b>This picks the watch's screen</b>, so the screen and dial can't be ordered until it's done.</p>
    <ol>
      <li><b>Call a print shop first.</b> Say: "Can you print one letter-size page on clear transparency film, with a laser printer, at 100% size?"</li>
      <li>Bring the <a href="dial-artwork/film-test.pdf" target="_blank">film test page</a> on your phone or a USB stick. It must print at <b>100%</b>, not "fit to page".</li>
      <li>Plug in the desk version and light up the screen. Lay the film flat on it.</li>
      <li>Try each dark band <b>indoors</b> first, then <b>outside in full sun</b>.</li>
      <li>Write down the darkest band you can still read in the sun, and send me a photo.</li>
    </ol>
    <p><b>Readable in the sun?</b> We use the small OLED screen. <b>Not readable?</b> We use LED digits with lit words. See <a href="#s-screens">Screen choices</a>.</p>`],
  ['yards', 'Check the yards at a golf course', '1 hour', `
    <p>Finding a course and showing the yards has only been tested on a computer. You need the laptop or a phone power bank to run it, a range finder, and a course on the <a href="#courses">Courses tab</a>.</p>
    <ol>
      <li>Turn it on outside and give the GPS a few minutes.</li>
      <li>Stand on a tee. It should name the course and the hole by itself.</li>
      <li>Compare <b>CENTER</b> with the range finder from 3 or 4 spots on the hole. GPS is usually within a few yards.</li>
      <li>Press the top button to mark a shot. You should feel a short buzz and see <b>MARKED</b>.</li>
      <li>Try the <a href="#n-slope">slope page</a> on a hole that goes uphill or downhill.</li>
    </ol>
    <p>Write down the hole, the watch's number and the range finder's number, and send them to me.</p>`],
  ['metal', 'Optional: test the watch\'s own metal outside', '20 minutes, on a dry day', `
    <p><b>What you're finding out:</b> how much signal the Miyota and the battery take away. Both have to sit about 4 mm from the GPS antenna inside the watch. Every version of the watch has both.</p>
    <p><b>Skipped for now (January 1, 2027).</b> The practice run indoors showed no big loss, but the signal drifted too much to count. Nothing else on this page needs it. <b>Think again before you pay for the circuit board:</b> that's what this result protects. Do it outside, with golf software version 4 or newer.</p>
    <p><b>You need:</b></p>
    <ul>
      <li>The desk version with the GPS working, and the laptop, charged</li>
      <li>The Miyota, <a href="#s-miyota">running</a>, with its coin cell in</li>
      <li>Cardboard, tape, 2 US nickels, a ruler and a little kitchen foil</li>
    </ul>
    <p class="warning"><b>Leave your real 500 mAh battery out of this.</b> Keep foil and metal off the breadboard, the boards and the wires. If rain starts, unplug USB and go in.</p>
    ${art('nowMetal')}
    <h3>Record and compare</h3>
    <p>Open this page on the laptop in <b>Chrome or Edge</b>. There are 5 recordings of 1 minute each, and the page counts down for you. <b>Keep this page open and in front.</b> Nothing to install.</p>
    <div id="metalTest"></div>
    <h3>What the numbers mean</h3>
    <ul>
      <li><b>3 dB lost or less:</b> good enough.</li>
      <li><b>3 to 6 dB:</b> borderline. Repeat it on another day.</li>
      <li><b>More than 6 dB, or 3 satellites lost:</b> fail. The circuit board's layout needs to change before you order it.</li>
    </ul>
    <p>Only the two runs at 4 mm count toward the answer. The limits are my judgment, and <b>a pass is only a clue</b>: the watch's real antenna is smaller and needs its own test. The results stay in this browser, and your position is never saved.</p>`],
  ['steel', 'Test steel beside the GPS', '20 minutes, on a dry day', `
    <p><b>What you're finding out:</b> how much signal steel takes away when it stands very close to a GPS antenna. That helps decide if the watch can ever have a steel case.</p>
    <p class="warning"><b>Wait for the printed bezel rings from JLC3DP.</b> Wrap one in foil and use it in place of the steel: it has the real shape, so it's a better test than a ruler. Do it outside. Indoors the signal drifted too much to count.</p>
    <p><b>You need:</b></p>
    <ul>
      <li>The desk version with the GPS working, and the laptop, charged</li>
      <li>Something flat, straight and <b>steel</b>, about 10 cm (4 inches) long: a steel ruler, or the flat side of a wide kitchen spatula</li>
      <li>5 US nickels, a piece of cardboard, a small cardboard box and tape</li>
    </ul>
    <p class="warning"><b>Keep the steel off the breadboard, the boards and the wires.</b> It can short them out. If rain starts, unplug USB and go in.</p>
    ${art('nowSteel')}
    <h3>Record and compare</h3>
    <p>Open this page on the laptop in <b>Chrome or Edge</b>. Before each recording, set up the picture for it. Each takes 1 minute, and the page counts down for you. <b>Keep this page open and in front.</b></p>
    <div id="steelTest"></div>
    <h3>What the numbers mean</h3>
    <ul>
      <li><b>3 dB lost or less:</b> good enough. 3 dB is half the signal.</li>
      <li><b>3 to 6 dB:</b> borderline.</li>
      <li><b>More than 6 dB, or 3 satellites lost:</b> fail.</li>
    </ul>
    <p>These limits are my judgment, not an official rule. <b>A pass is only a clue:</b> your desk antenna is bigger than the watch's, and one piece of steel isn't a case that goes all the way around. The results stay in this browser, and your position is never saved.</p>`],
];

// What the board test said about the XIAO by itself: the parts that passed and the ones that didn't.
const BOARD_PARTS = ['USB', '3.3V power', 'Heat', 'Motion sensor', 'Microphone'];
function boardResults(text) {
  const report = text.split('Board check,').slice(1).filter((r) => r.includes('Parts you wire up')).pop();
  if (!report) return null;
  const good = BOARD_PARTS.filter((p) => new RegExp(`^\\s*${p.replace('.', '\\.')}\\s+OK\\b`, 'm').test(report));
  const stuck = (report.match(/STUCK while trying: (.+)/) || [])[1];
  return { good, stuck: stuck && stuck.trim(), bad: BOARD_PARTS.filter((p) => !good.includes(p)), screen: /^\s*Screen\s+OK\b/m.test(report), report: `Board check,${report}`.split('Parts you wire up')[0].trim() };
}
// Listens to the board test over USB for a few reports. The first can come too soon for the microphone.
async function readBoardTest(serial = navigator.serial, patience = 11000, heard = () => {}, ask = '') {
  const port = await serial.requestPort();
  await port.open({ baudRate: 115200 });
  let text = '';
  try {
    await port.setSignals({ dataTerminalReady: true }); // the board stays quiet without this
    if (ask) {
      const writer = port.writable.getWriter();
      await writer.write(new TextEncoder().encode(ask));
      writer.releaseLock();
    }
    const reader = port.readable.getReader(), decoder = new TextDecoder();
    const timer = setTimeout(() => reader.cancel().catch(() => {}), patience);
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        if (heard(text)) break;
      }
    } finally {
      clearTimeout(timer);
      reader.releaseLock();
    }
  } finally {
    await port.close().catch(() => {});
  }
  return text;
}
async function showBoardTest() {
  const button = document.getElementById('readTest'), box = document.getElementById('testText');
  const say = (words) => { document.getElementById('testSays').textContent = words; };
  if (!navigator.serial) { say('This browser can\'t talk to a USB device. Open this page in Chrome or Edge on the laptop.'); return; }
  button.disabled = true;
  box.hidden = true;
  say('Pick XIAO nRF52840 Sense in the list, then press Connect. It takes about 10 seconds.');
  try {
    const results = boardResults(await readBoardTest());
    if (!results) say('The XIAO connected but sent no results. Is its light going red, green, blue? If not, do steps B to D again.');
    else {
      say(results.bad.length || results.stuck ? `${results.bad.length ? `Problem with: ${results.bad.join(', ')}. ` : ''}${results.stuck ? `Got stuck on: ${results.stuck}. ` : ''}Send me a photo of this.` : 'All 5 checks passed. This XIAO works.');
      box.textContent = results.report;
      box.hidden = false;
    }
  } catch (e) {
    say(e.name === 'NotFoundError' ? 'Nothing was picked. If the list was empty, the XIAO isn\'t running the test yet.'
      : 'Could not connect. Unplug the XIAO, plug it back in and try again.');
  }
  button.disabled = false;
}

// Listens until both buttons have been pressed, or 20 seconds are up.
async function showButtonTest() {
  const button = document.getElementById('readButtons');
  const say = (words) => { document.getElementById('buttonsSay').textContent = words; };
  if (!navigator.serial) { say('This browser can\'t talk to a USB device. Open this page in Chrome or Edge on the laptop.'); return; }
  button.disabled = true;
  say('Pick XIAO nRF52840 Sense in the list, then press Connect.');
  const NAMES = { Crown: 'Top pusher', Pusher: 'Bottom pusher' }; // the board test still sends their old names
  const pressed = (text) => Object.keys(NAMES).filter((b) => text.includes(`${b} button pressed`)).map((b) => NAMES[b]);
  try {
    const text = await readBoardTest(navigator.serial, 20000, (sofar) => {
      const got = pressed(sofar);
      say(got.length ? `${got.join(' and ')} seen. Now press the other one.` : 'Listening. Press both buttons now.');
      return got.length === 2;
    });
    const got = pressed(text);
    say(got.length === 2 ? 'Both buttons work.' : got.length ? `Only the ${got[0].toLowerCase()} was seen. Check the other button's wires.`
      : text ? 'No presses were seen. Check the wires, then try again.' : 'The XIAO connected but sent nothing. Unplug it, plug it back in and try again.');
  } catch (e) {
    say(e.name === 'NotFoundError' ? 'Nothing was picked. If the list was empty, check the USB cable and the XIAO\'s light.'
      : 'Could not connect. Unplug the XIAO, plug it back in and try again.');
  }
  button.disabled = false;
}

// The golf software answers h with one line: CONDOR screen OK, motion OK, GPS letters 0, courses 302
async function showCondorTest() {
  const button = document.getElementById('readCondor');
  const say = (words) => { document.getElementById('condorSays').textContent = words; };
  if (!navigator.serial) { say('This browser can\'t talk to a USB device. Open this page in Chrome or Edge on the laptop.'); return; }
  button.disabled = true;
  say('Pick XIAO nRF52840 Sense in the list, then press Connect.');
  const line = /CONDOR screen (\w+), motion (\w+), GPS letters (\d+), courses (\d+)(?:, battery (\d+) mV)?[^\r\n]*\r?\n/;
  try {
    const text = await readBoardTest(navigator.serial, 6000, (sofar) => line.test(sofar), 'h');
    const got = text.match(line);
    say(got ? `The golf software is running with ${got[4]} courses. Screen: ${got[1]}. Motion sensor: ${got[2]}. GPS: ${got[3] === '0' ? 'nothing heard. That is normal if you haven\'t wired it yet' : 'talking'}.${got[5] ? ` Battery reading: ${(got[5] / 1000).toFixed(2)} V, which means nothing until a battery is connected.` : ''}`
      : /Board check|button pressed/.test(text) ? 'The old board test is still on the XIAO. Load the golf software again.' : 'The XIAO connected but didn\'t answer. Unplug it, plug it back in and try again.');
  } catch (e) {
    say(e.name === 'NotFoundError' ? 'Nothing was picked. If the list was empty, the golf software may not have started. Tell me.'
      : 'Could not connect. Unplug the XIAO, plug it back in and try again.');
  }
  button.disabled = false;
}

async function showScreenTest() {
  const button = document.getElementById('readScreen');
  const say = (words) => { document.getElementById('screenSays').textContent = words; };
  if (!navigator.serial) { say('This browser can\'t talk to a USB device. Open this page in Chrome or Edge on the laptop.'); return; }
  button.disabled = true;
  say('Pick XIAO nRF52840 Sense in the list, then press Connect. It takes about 10 seconds.');
  try {
    const results = boardResults(await readBoardTest());
    say(!results ? 'The XIAO connected but sent no results. Is its light going red, green, blue?'
      : results.screen ? 'The XIAO found the screen. Every dot should be lit.'
        : `The XIAO works but can\'t find the screen${results.stuck ? `, and got stuck on: ${results.stuck}` : ''}. Unplug USB, then check all four cable wires.`);
  } catch (e) {
    say(e.name === 'NotFoundError' ? 'Nothing was picked. If the list was empty, check the USB cable and the XIAO\'s light.'
      : 'Could not connect. Unplug the XIAO, plug it back in and try again.');
  }
  button.disabled = false;
}

// Steps that are finished, ticked for everyone.
const NOW_DONE = ['bag', 'light', 'laptop', 'screen', 'twobuttons', 'condor', 'meter', 'button', 'solder', 'buzzer', 'miyota'];

function setUpNow() {
  const box = document.getElementById('now');
  const done = savedTicks('watchNow', NOW_DONE);
  const next = NOW_STEPS.find(([id]) => !done[id]);
  box.innerHTML = `<h2>Do now</h2>
    <p>Everything you can do with the parts that are here, in order. Finished steps are folded away: press one to open it again.</p>
    <div class="stepMenu" id="nowMenu"></div>
    ${NOW_STEPS.map(([id, title, time, body], i) => foldStep({ id: `n-${id}`, mark: i + 1, title, side: time, done: done[id], open: next && next[0] === id,
      body: `${body}<label class="tick"><input type="checkbox" data-now="${id}" ${done[id] ? 'checked' : ''}> Step ${i + 1} is done</label>` })).join('')}
    <p>After these, the <a href="#steps">Build steps</a> tab has the rest of the way to the finished watch.</p>`;
  const redraw = setUpStepMenu(document.getElementById('nowMenu'), () => NOW_STEPS.map(([id, title], i) => ({ id: `n-${id}`, title: `${i + 1}. ${title}`, done: done[id] })));
  setUpSignalTest(STEEL_TEST);
  setUpSignalTest(METAL_TEST);
  document.getElementById('readTest').addEventListener('click', showBoardTest);
  document.getElementById('readScreen').addEventListener('click', showScreenTest);
  document.getElementById('readButtons').addEventListener('click', showButtonTest);
  document.getElementById('readCondor').addEventListener('click', showCondorTest);
  box.addEventListener('change', (e) => {
    const id = e.target.dataset.now;
    if (!id) return;
    done[id] = e.target.checked;
    markFold(e.target.closest('.fold'), e.target.checked);
    saveTicks('watchNow', done);
    redraw();
  });
}
