"""Builds a female body with the same recipe, bones and mesh as the male one: runs ../body/build_body.py on MakeHuman's
female shape files. Usage: MH_DATA=<makehuman data folder> python3 tools/female/build.py <A|B|C> <output.js>"""
import json, os, sys
A, W = 'averagemuscle-averageweight', 'maxmuscle-averageweight'
T, U = 'averagemuscle-minweight', 'maxmuscle-minweight'
def cup(k, w): return {'breast/female-young-%s-mincup-averagefirmness' % k: w}   # nearly flat: fit.mjs shapes the bust
def both(k, w): return {'armslegs/%s-%s' % (s, k): w for s in 'lr'}
def size(k, w): return {'measure/measure-' + k: w}
# MakeHuman's woman has narrow shoulders, short arms, fingers and feet, and a very small waist next to the survey in
# measure.mjs. These sliders bring the bones to the measured lengths, the same for every option; fit.mjs does the rest.
FOOT_L, FOOT_W = .27, .21   # shorter and narrower than the survey's middle woman: Miguel's call
BONES = {**size('shoulder-dist-incr', .55), **size('upperarm-length-incr', .22), **size('lowerarm-length-incr', .50),
         **both('foot-scale-depth-incr', FOOT_L), **both('foot-scale-horiz-decr', FOOT_W), **both('hand-fingers-length-incr', .68)}
FACE = {'mouth/mouth-angles-up': .15, 'eyebrows/eyebrows-trans-up': .15, 'mouth/mouth-lowerlip-volume-incr': .25, 'mouth/mouth-upperlip-volume-incr': .2,
        'chin/chin-width-decr': .35, 'chin/chin-prominent-decr': .2, 'head/head-oval': .35, 'nose/nose-scale-horiz-decr': .3, 'nose/nose-scale-vert-decr': .15,
        **{'eyes/%s-eye-scale-incr' % s: .25 for s in 'lr'}, **{'cheek/%s-cheek-bones-incr' % s: .2 for s in 'lr'}}
def cfg(mix, small, flesh, back=0):
    e = {**BONES, **FACE, **flesh, 'torso/torso-muscle-dorsi-incr': back}
    for k, w in mix.items(): e.update(cup(k, w * small))
    return {'race': 1, 'mix': mix, 'extra': e,
            'height': {'female-young-%s-maxheight' % k: w * .2 for k, w in mix.items()},
            'prop': {'female-young-%s-idealproportions' % k: w * .5 for k, w in mix.items()}}
def flesh(waist, butt, thigh, calf, arm, delt, fore, wrist, thighm):
    return {**size('waist-circ-incr', waist), 'buttocks/buttocks-volume-incr': butt, **size('thigh-circ-incr', thigh), **both('lowerleg-muscle-incr', calf),
            **both('upperarm-muscle-incr', arm), **both('upperarm-shoulder-muscle-incr', delt), **both('lowerarm-muscle-incr', fore), **size('wrist-circ-incr', wrist),
            **both('upperleg-muscle-incr', thighm), **size('ankle-circ-incr', .1), **size('neck-circ-incr', .3)}
OPTIONS = {
    'A': cfg({T: .65, A: .20, U: .15}, .5, flesh(.40, .30, .25, .10, .00, .00, .12, .22, .00)),   # lean runner
    'B': cfg({A: .25, W: .40, U: .35}, .9, flesh(.60, .60, .45, .25, .30, .15, .30, .25, .30)),   # athletic
    'C': cfg({W: 1.0}, .5, flesh(.85, .85, .55, .45, .70, .70, .55, .30, 1.0), .6),           # strong
}
here = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(here, '../body/build_body.py')).read()
for a, b in (("'universal-male-young-'", "'universal-female-young-'"), ("'-male-young'", "'-female-young'")):
    assert src.count(a) == 1, 'build_body.py changed: ' + a
    src = src.replace(a, b)
if __name__ == '__main__':
    opt, out = sys.argv[1:3]; os.environ['CFG'] = json.dumps(OPTIONS[opt]); sys.argv = ['build_body.py', out]
    exec(compile(src, 'build_body.py', 'exec'), {'__name__': '__main__'})
