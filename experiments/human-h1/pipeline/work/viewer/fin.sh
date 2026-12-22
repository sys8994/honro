cd /home/user/human/work/viewer; HB=${HB:-../final/hair}; FULL=$HB/hair.npz; [ -f $FULL ] || FULL=$HB/hair_low.npz
STEP=${STEP:-1} ./rebuild.sh ../final/head_fin.npz ../tex/finF_albedo.png ../tex/finF_rough.png ../tex/finF_bump.png ../tex/eye3.png $FULL $HB/hair_low.npz ../final/face_fin.npz ../clothA/cloth.blend
